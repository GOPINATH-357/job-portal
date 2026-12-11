from datetime import datetime

from pydantic import BaseModel, Field, field_validator

from app.schemas.common import ORMModel, split_csv


class CandidateProfileUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    phone: str | None = Field(default=None, max_length=30)
    headline: str | None = Field(default=None, max_length=160)
    skills: list[str] = []
    location: str | None = Field(default=None, max_length=120)
    experience_years: int = Field(default=0, ge=0, le=60)
    bio: str | None = Field(default=None, max_length=4000)


class CandidateProfileOut(ORMModel):
    headline: str | None
    skills: list[str]
    location: str | None
    experience_years: int
    bio: str | None
    resume_filename: str | None
    resume_uploaded_at: datetime | None

    _split = field_validator("skills", mode="before")(split_csv)


class CandidateSummary(ORMModel):
    """What a recruiter sees about an applicant."""

    id: int
    full_name: str
    email: str
    phone: str | None
    headline: str | None = None
    skills: list[str] = []
    location: str | None = None
    experience_years: int = 0
