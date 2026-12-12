from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_recruiter
from app.models import Company, Job, User
from app.schemas.company import CompanyOut, CompanyUpdate
from app.schemas.job import JobOut

router = APIRouter(prefix="/api/companies", tags=["Companies"])


def _with_counts(db: Session, company: Company) -> CompanyOut:
    open_jobs = db.scalar(select(func.count(Job.id)).where(Job.company_id == company.id, Job.is_active.is_(True)))
    out = CompanyOut.model_validate(company)
    out.open_jobs = open_jobs or 0
    return out


@router.get("", response_model=list[CompanyOut])
def list_companies(
    q: str | None = None,
    location: str | None = None,
    industry: list[str] = Query(default=[]),
    db: Session = Depends(get_db),
):
    """Public company directory with optional name/location/industry filters."""
    stmt = select(Company).order_by(Company.name)
    if q:
        stmt = stmt.where(Company.name.ilike(f"%{q.strip()}%"))
    if location:
        stmt = stmt.where(Company.location.ilike(f"%{location.strip()}%"))
    if industry:
        stmt = stmt.where(Company.industry.in_(industry))
    return [_with_counts(db, c) for c in db.scalars(stmt).all()]


@router.get("/industries", response_model=list[str])
def list_industries(db: Session = Depends(get_db)):
    rows = db.scalars(select(Company.industry).where(Company.industry.is_not(None)).distinct()).all()
    return sorted(r for r in rows if r)


@router.get("/me", response_model=CompanyOut)
def my_company(user: User = Depends(require_recruiter), db: Session = Depends(get_db)):
    if not user.company:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Company profile not found.")
    return _with_counts(db, user.company)


@router.put("/me", response_model=CompanyOut)
def update_company(body: CompanyUpdate, user: User = Depends(require_recruiter), db: Session = Depends(get_db)):
    company = user.company or Company(recruiter_id=user.id, name=body.name)
    if company.id is None:
        db.add(company)
    for field, value in body.model_dump().items():
        setattr(company, field, value)
    db.commit()
    db.refresh(company)
    return _with_counts(db, company)


@router.get("/{company_id}", response_model=CompanyOut)
def public_company(company_id: int, db: Session = Depends(get_db)):
    company = db.get(Company, company_id)
    if not company:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Company not found.")
    return _with_counts(db, company)


@router.get("/{company_id}/jobs", response_model=list[JobOut])
def company_jobs(company_id: int, db: Session = Depends(get_db)):
    return db.scalars(
        select(Job).where(Job.company_id == company_id, Job.is_active.is_(True)).order_by(Job.created_at.desc())
    ).all()
