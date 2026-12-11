from datetime import datetime

from pydantic import BaseModel, EmailStr, Field, model_validator

from app.models import UserRole
from app.schemas.common import ORMModel


class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)
    phone: str | None = Field(default=None, max_length=30)
    role: UserRole
    company_name: str | None = Field(default=None, max_length=160)

    @model_validator(mode="after")
    def recruiter_needs_company(self):
        if self.role == UserRole.RECRUITER and not (self.company_name or "").strip():
            raise ValueError("Company name is required for recruiters")
        return self


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class UserOut(ORMModel):
    id: int
    full_name: str
    email: str
    phone: str | None
    role: UserRole
    created_at: datetime


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut
