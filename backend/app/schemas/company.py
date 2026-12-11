from datetime import datetime

from pydantic import BaseModel, Field

from app.schemas.common import ORMModel


class CompanyUpdate(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    website: str | None = Field(default=None, max_length=255)
    industry: str | None = Field(default=None, max_length=120)
    company_size: str | None = Field(default=None, max_length=40)
    location: str | None = Field(default=None, max_length=120)
    founded_year: int | None = Field(default=None, ge=1800, le=2100)
    description: str | None = Field(default=None, max_length=5000)


class CompanyBrief(ORMModel):
    id: int
    name: str
    industry: str | None
    location: str | None


class CompanyOut(CompanyBrief):
    website: str | None
    company_size: str | None
    founded_year: int | None
    description: str | None
    created_at: datetime
    open_jobs: int = 0
