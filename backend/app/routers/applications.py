from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import FileResponse
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.core.database import get_db
from app.core.deps import get_current_user, require_candidate, require_recruiter
from app.models import (
    FINAL_STATUSES, Application, ApplicationStatus, Job, User, UserRole,
)
from app.schemas.application import (
    ApplyRequest, CandidateApplicationOut, DashboardStats, RecruiterApplicationOut, StatusUpdate,
)
from app.services.applications import change_status, to_recruiter_view
from app.services.storage import resolve_file

router = APIRouter(prefix="/api", tags=["Applications"])


# ---------- Candidate ----------

@router.post("/applications", response_model=CandidateApplicationOut, status_code=status.HTTP_201_CREATED)
def apply(body: ApplyRequest, user: User = Depends(require_candidate), db: Session = Depends(get_db)):
    job = db.get(Job, body.job_id)
    if not job:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Job not found.")
    if not job.is_active:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "This job is no longer accepting applications.")

    profile = user.candidate_profile
    if not profile or not profile.resume_path:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Upload your resume in your profile before applying.")

    exists = db.scalar(select(Application).where(Application.job_id == job.id, Application.candidate_id == user.id))
    if exists:
        raise HTTPException(status.HTTP_409_CONFLICT, "You have already applied to this job.")

    app = Application(
        job_id=job.id,
        candidate_id=user.id,
        cover_letter=body.cover_letter,
        resume_path=profile.resume_path,
        resume_filename=profile.resume_filename,
        status=ApplicationStatus.APPLIED,
    )
    db.add(app)
    db.flush()
    change_status(db, app, ApplicationStatus.APPLIED, user.id, "Application submitted")
    db.commit()
    db.refresh(app)
    return app


@router.get("/applications/me", response_model=list[CandidateApplicationOut])
def my_applications(
    status_filter: ApplicationStatus | None = Query(None, alias="status"),
    user: User = Depends(require_candidate),
    db: Session = Depends(get_db),
):
    stmt = (
        select(Application)
        .options(selectinload(Application.job).selectinload(Job.company), selectinload(Application.history))
        .where(Application.candidate_id == user.id)
        .order_by(Application.updated_at.desc())
    )
    if status_filter:
        stmt = stmt.where(Application.status == status_filter)
    return db.scalars(stmt).all()


@router.patch("/applications/{app_id}/withdraw", response_model=CandidateApplicationOut)
def withdraw(app_id: int, user: User = Depends(require_candidate), db: Session = Depends(get_db)):
    app = db.get(Application, app_id)
    if not app or app.candidate_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Application not found.")
    if app.status in FINAL_STATUSES:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "This application is already closed.")
    change_status(db, app, ApplicationStatus.WITHDRAWN, user.id, "Withdrawn by candidate")
    db.commit()
    db.refresh(app)
    return app


# ---------- Recruiter ----------

def _recruiter_app(db: Session, app_id: int, user: User) -> Application:
    app = db.get(Application, app_id)
    if not app or not user.company or app.job.company_id != user.company.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Application not found.")
    return app


@router.get("/recruiter/jobs/{job_id}/applications", response_model=list[RecruiterApplicationOut])
def job_applications(
    job_id: int,
    status_filter: ApplicationStatus | None = Query(None, alias="status"),
    user: User = Depends(require_recruiter),
    db: Session = Depends(get_db),
):
    job = db.get(Job, job_id)
    if not job or not user.company or job.company_id != user.company.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Job not found.")
    stmt = (
        select(Application)
        .options(selectinload(Application.candidate).selectinload(User.candidate_profile), selectinload(Application.history))
        .where(Application.job_id == job_id)
        .order_by(Application.applied_at.desc())
    )
    if status_filter:
        stmt = stmt.where(Application.status == status_filter)
    return [to_recruiter_view(a) for a in db.scalars(stmt).all()]


@router.patch("/recruiter/applications/{app_id}/status", response_model=RecruiterApplicationOut)
def update_status(app_id: int, body: StatusUpdate, user: User = Depends(require_recruiter), db: Session = Depends(get_db)):
    app = _recruiter_app(db, app_id, user)
    if body.status == ApplicationStatus.WITHDRAWN:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Only the candidate can withdraw an application.")
    if app.status == ApplicationStatus.WITHDRAWN:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "The candidate withdrew this application.")
    if body.note is not None:
        app.recruiter_note = body.note
    if body.status != app.status:
        change_status(db, app, body.status, user.id, body.note)
    db.commit()
    db.refresh(app)
    return to_recruiter_view(app)


@router.get("/recruiter/dashboard", response_model=DashboardStats)
def dashboard(user: User = Depends(require_recruiter), db: Session = Depends(get_db)):
    if not user.company:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Company profile not found.")
    cid = user.company.id

    total_jobs = db.scalar(select(func.count(Job.id)).where(Job.company_id == cid)) or 0
    active_jobs = db.scalar(select(func.count(Job.id)).where(Job.company_id == cid, Job.is_active.is_(True))) or 0
    counts = dict(
        db.execute(
            select(Application.status, func.count(Application.id))
            .join(Job).where(Job.company_id == cid).group_by(Application.status)
        ).all()
    )
    by_status = {s.value: counts.get(s, 0) for s in ApplicationStatus}
    recent = db.scalars(
        select(Application)
        .join(Job).where(Job.company_id == cid)
        .options(selectinload(Application.candidate).selectinload(User.candidate_profile), selectinload(Application.history))
        .order_by(Application.applied_at.desc()).limit(6)
    ).all()

    return DashboardStats(
        active_jobs=active_jobs,
        total_jobs=total_jobs,
        total_applications=sum(by_status.values()),
        new_applications=by_status["APPLIED"],
        shortlisted=by_status["SHORTLISTED"],
        interviews=by_status["INTERVIEW"],
        hired=by_status["HIRED"],
        by_status=by_status,
        recent_applications=[to_recruiter_view(a) for a in recent],
    )


# ---------- Shared: resume download ----------

@router.get("/applications/{app_id}/resume")
def application_resume(app_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    app = db.get(Application, app_id)
    if not app:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Application not found.")

    if user.role == UserRole.CANDIDATE:
        if app.candidate_id != user.id:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Application not found.")
    else:
        app = _recruiter_app(db, app_id, user)
        # Opening a resume moves a fresh application into review automatically
        if app.status == ApplicationStatus.APPLIED:
            change_status(db, app, ApplicationStatus.UNDER_REVIEW, user.id, "Resume viewed by recruiter")
            db.commit()

    return FileResponse(resolve_file(app.resume_path), filename=app.resume_filename)
