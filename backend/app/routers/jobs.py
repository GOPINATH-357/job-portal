import math

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.security import HTTPAuthorizationCredentials
from jwt import InvalidTokenError
from sqlalchemy import case, func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.deps import bearer_scheme, require_recruiter
from app.core.security import decode_access_token
from app.models import Application, ApplicationStatus, Company, EmploymentType, Job, User, UserRole, WorkMode
from app.schemas.common import Message, join_csv
from app.schemas.job import JobCreate, JobDetailOut, JobPage, JobUpdate, RecruiterJobOut

router = APIRouter(prefix="/api/jobs", tags=["Jobs"])


# ---------- Public: search & detail ----------

@router.get("", response_model=JobPage)
def search_jobs(
    q: str | None = Query(None, description="Keyword in title, description or company"),
    skill: str | None = Query(None, description="Comma-separated skills, matches any"),
    location: str | None = None,
    salary_min: int | None = Query(None, ge=0, description="Jobs paying at least this per year"),
    employment_type: list[EmploymentType] | None = Query(None),
    work_mode: list[WorkMode] | None = Query(None),
    experience: int | None = Query(None, ge=0, description="Candidate's years of experience"),
    sort: str = Query("newest", pattern="^(newest|salary)$"),
    page: int = Query(1, ge=1),
    size: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db),
):
    stmt = select(Job).join(Job.company).where(Job.is_active.is_(True))

    if q:
        like = f"%{q.strip()}%"
        stmt = stmt.where(or_(Job.title.ilike(like), Job.description.ilike(like), Company.name.ilike(like)))
    if skill:
        skills = [s.strip() for s in skill.split(",") if s.strip()]
        if skills:
            stmt = stmt.where(or_(*[Job.skills.ilike(f"%{s}%") for s in skills]))
    if location:
        stmt = stmt.where(Job.location.ilike(f"%{location.strip()}%"))
    if salary_min is not None:
        # include a job if its upper bound (or lower bound when no upper) reaches the expectation
        stmt = stmt.where(func.coalesce(Job.salary_max, Job.salary_min) >= salary_min)
    if employment_type:
        stmt = stmt.where(Job.employment_type.in_(employment_type))
    if work_mode:
        stmt = stmt.where(Job.work_mode.in_(work_mode))
    if experience is not None:
        stmt = stmt.where(Job.experience_min <= experience)

    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0

    if sort == "salary":
        stmt = stmt.order_by(func.coalesce(Job.salary_max, Job.salary_min, 0).desc(), Job.created_at.desc())
    else:
        stmt = stmt.order_by(Job.created_at.desc())

    items = db.scalars(stmt.options(joinedload(Job.company)).offset((page - 1) * size).limit(size)).all()
    return JobPage(items=items, total=total, page=page, size=size, pages=max(1, math.ceil(total / size)))


# ---------- Recruiter: own jobs (declared before /{job_id}) ----------

@router.get("/mine", response_model=list[RecruiterJobOut])
def my_jobs(user: User = Depends(require_recruiter), db: Session = Depends(get_db)):
    if not user.company:
        return []
    rows = db.execute(
        select(
            Job,
            func.count(Application.id),
            func.sum(case((Application.status == ApplicationStatus.APPLIED, 1), else_=0)),
        )
        .outerjoin(Application, Application.job_id == Job.id)
        .where(Job.company_id == user.company.id)
        .group_by(Job.id)
        .order_by(Job.created_at.desc())
    ).all()
    result = []
    for job, count, new_count in rows:
        out = RecruiterJobOut.model_validate(job)
        out.applicant_count = count or 0
        out.new_applicant_count = int(new_count or 0)
        result.append(out)
    return result


@router.post("", response_model=RecruiterJobOut, status_code=status.HTTP_201_CREATED)
def create_job(body: JobCreate, user: User = Depends(require_recruiter), db: Session = Depends(get_db)):
    if not user.company:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Set up your company profile before posting jobs.")
    data = body.model_dump()
    data["skills"] = join_csv(body.skills)
    job = Job(company_id=user.company.id, **data)
    db.add(job)
    db.commit()
    db.refresh(job)
    return job


def _owned_job(db: Session, job_id: int, user: User) -> Job:
    job = db.get(Job, job_id)
    if not job:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Job not found.")
    if not user.company or job.company_id != user.company.id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You can only manage your own company's jobs.")
    return job


@router.put("/{job_id}", response_model=RecruiterJobOut)
def update_job(job_id: int, body: JobUpdate, user: User = Depends(require_recruiter), db: Session = Depends(get_db)):
    job = _owned_job(db, job_id, user)
    data = body.model_dump()
    data["skills"] = join_csv(body.skills)
    for field, value in data.items():
        setattr(job, field, value)
    db.commit()
    db.refresh(job)
    return job


@router.patch("/{job_id}/toggle", response_model=RecruiterJobOut)
def toggle_job(job_id: int, user: User = Depends(require_recruiter), db: Session = Depends(get_db)):
    """Close a job to new applicants, or reopen it."""
    job = _owned_job(db, job_id, user)
    job.is_active = not job.is_active
    db.commit()
    db.refresh(job)
    return job


@router.delete("/{job_id}", response_model=Message)
def delete_job(job_id: int, user: User = Depends(require_recruiter), db: Session = Depends(get_db)):
    job = _owned_job(db, job_id, user)
    db.delete(job)
    db.commit()
    return Message(message="Job deleted")


@router.get("/{job_id}", response_model=JobDetailOut)
def job_detail(
    job_id: int,
    creds: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
):
    job = db.scalar(select(Job).options(joinedload(Job.company)).where(Job.id == job_id))
    if not job:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Job not found.")

    out = JobDetailOut.model_validate(job)
    # Optional auth: tell a signed-in candidate whether they already applied
    if creds:
        try:
            payload = decode_access_token(creds.credentials)
            if payload.get("role") == UserRole.CANDIDATE.value:
                app = db.scalar(
                    select(Application).where(Application.job_id == job_id, Application.candidate_id == int(payload["sub"]))
                )
                if app:
                    out.has_applied = True
                    out.application_status = app.status.value
        except (InvalidTokenError, KeyError, ValueError):
            pass

    if not job.is_active and not out.has_applied:
        # Closed jobs stay visible to the owner via /mine; others just see it closed
        pass
    return out
