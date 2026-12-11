from datetime import datetime

from pydantic import BaseModel, Field

from app.models import ApplicationStatus
from app.schemas.candidate import CandidateSummary
from app.schemas.common import ORMModel
from app.schemas.job import JobOut


class ApplyRequest(BaseModel):
    job_id: int
    cover_letter: str | None = Field(default=None, max_length=5000)


class StatusUpdate(BaseModel):
    status: ApplicationStatus
    note: str | None = Field(default=None, max_length=500)


class StatusHistoryOut(ORMModel):
    status: ApplicationStatus
    note: str | None
    changed_at: datetime


class ApplicationBase(ORMModel):
    id: int
    status: ApplicationStatus
    cover_letter: str | None
    resume_filename: str
    applied_at: datetime
    updated_at: datetime
    history: list[StatusHistoryOut] = []


class CandidateApplicationOut(ApplicationBase):
    """Candidate's view: their application + the job it belongs to."""

    job: JobOut


class RecruiterApplicationOut(ApplicationBase):
    """Recruiter's view: the applicant + private note."""

    job_id: int
    job_title: str
    recruiter_note: str | None
    candidate: CandidateSummary


class DashboardStats(BaseModel):
    active_jobs: int
    total_jobs: int
    total_applications: int
    new_applications: int
    shortlisted: int
    interviews: int
    hired: int
    by_status: dict[str, int]
    recent_applications: list[RecruiterApplicationOut]
