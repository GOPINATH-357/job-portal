from datetime import datetime

from fastapi import APIRouter, Depends, File, UploadFile
from fastapi.responses import FileResponse
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_candidate
from app.models import CandidateProfile, User
from app.schemas.candidate import CandidateProfileOut, CandidateProfileUpdate
from app.schemas.common import join_csv
from app.services.storage import resolve_file, save_resume

router = APIRouter(prefix="/api/candidates/me", tags=["Candidate profile"])


def _profile(db: Session, user: User) -> CandidateProfile:
    profile = user.candidate_profile
    if profile is None:
        profile = CandidateProfile(user_id=user.id)
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile


@router.get("/profile", response_model=CandidateProfileOut)
def get_profile(user: User = Depends(require_candidate), db: Session = Depends(get_db)):
    return _profile(db, user)


@router.put("/profile", response_model=CandidateProfileOut)
def update_profile(body: CandidateProfileUpdate, user: User = Depends(require_candidate), db: Session = Depends(get_db)):
    profile = _profile(db, user)
    if body.full_name:
        user.full_name = body.full_name.strip()
    user.phone = body.phone
    profile.headline = body.headline
    profile.skills = join_csv(body.skills)
    profile.location = body.location
    profile.experience_years = body.experience_years
    profile.bio = body.bio
    db.commit()
    db.refresh(profile)
    return profile


@router.post("/resume", response_model=CandidateProfileOut)
def upload_resume(file: UploadFile = File(...), user: User = Depends(require_candidate), db: Session = Depends(get_db)):
    profile = _profile(db, user)
    path, original = save_resume(file, user.id)
    profile.resume_path = path
    profile.resume_filename = original
    profile.resume_uploaded_at = datetime.utcnow()
    db.commit()
    db.refresh(profile)
    return profile


@router.get("/resume")
def download_my_resume(user: User = Depends(require_candidate), db: Session = Depends(get_db)):
    profile = _profile(db, user)
    if not profile.resume_path:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "You haven't uploaded a resume yet.")
    return FileResponse(resolve_file(profile.resume_path), filename=profile.resume_filename)
