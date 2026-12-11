from datetime import datetime

from pydantic import BaseModel, Field, field_validator, model_validator

from app.models import EmploymentType, WorkMode
from app.schemas.common import ORMModel, split_csv
from app.schemas.company import CompanyBrief


class JobCreate(BaseModel):
    title: str = Field(min_length=3, max_length=160)
    description: str = Field(min_length=20)
    responsibilities: str | None = None
    skills: list[str] = Field(min_length=1)
    location: str = Field(min_length=2, max_length=120)
    employment_type: EmploymentType
    work_mode: WorkMode = WorkMode.ONSITE
    salary_min: int | None = Field(default=None, ge=0)
    salary_max: int | None = Field(default=None, ge=0)
    salary_currency: str = Field(default="INR", max_length=8)
    experience_min: int = Field(default=0, ge=0, le=50)
    experience_max: int | None = Field(default=None, ge=0, le=50)
    openings: int = Field(default=1, ge=1, le=1000)
    is_active: bool = True

    @model_validator(mode="after")
    def check_ranges(self):
        if self.salary_min is not None and self.salary_max is not None and self.salary_min > self.salary_max:
            raise ValueError("Minimum salary cannot be greater than maximum salary")
        if self.experience_max is not None and self.experience_min > self.experience_max:
            raise ValueError("Minimum experience cannot be greater than maximum experience")
        return self


class JobUpdate(JobCreate):
    pass


class JobOut(ORMModel):
    id: int
    title: str
    description: str
    responsibilities: str | None
    skills: list[str]
    location: str
    employment_type: EmploymentType
    work_mode: WorkMode
    salary_min: int | None
    salary_max: int | None
    salary_currency: str
    experience_min: int
    experience_max: int | None
    openings: int
    is_active: bool
    created_at: datetime
    updated_at: datetime
    company: CompanyBrief

    _split = field_validator("skills", mode="before")(split_csv)


class JobDetailOut(JobOut):
    has_applied: bool = False
    application_status: str | None = None


class RecruiterJobOut(JobOut):
    applicant_count: int = 0
    new_applicant_count: int = 0


class JobPage(BaseModel):
    items: list[JobOut]
    total: int
    page: int
    size: int
    pages: int
