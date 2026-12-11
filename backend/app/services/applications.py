from sqlalchemy.orm import Session

from app.models import Application, ApplicationStatus, ApplicationStatusHistory
from app.schemas.application import RecruiterApplicationOut
from app.schemas.candidate import CandidateSummary
from app.schemas.common import split_csv


def change_status(db: Session, app: Application, new_status: ApplicationStatus, user_id: int, note: str | None = None):
    app.status = new_status
    db.add(ApplicationStatusHistory(application_id=app.id, status=new_status, note=note, changed_by=user_id))


def to_recruiter_view(app: Application) -> RecruiterApplicationOut:
    user = app.candidate
    profile = user.candidate_profile
    candidate = CandidateSummary(
        id=user.id,
        full_name=user.full_name,
        email=user.email,
        phone=user.phone,
        headline=profile.headline if profile else None,
        skills=split_csv(profile.skills) if profile else [],
        location=profile.location if profile else None,
        experience_years=profile.experience_years if profile else 0,
    )
    return RecruiterApplicationOut(
        id=app.id,
        status=app.status,
        cover_letter=app.cover_letter,
        resume_filename=app.resume_filename,
        applied_at=app.applied_at,
        updated_at=app.updated_at,
        history=app.history,
        job_id=app.job_id,
        job_title=app.job.title,
        recruiter_note=app.recruiter_note,
        candidate=candidate,
    )
