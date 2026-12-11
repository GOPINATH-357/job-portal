import os
import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile, status

from app.core.config import settings

ALLOWED_EXTENSIONS = {".pdf", ".doc", ".docx"}
RESUME_DIR = Path(settings.UPLOAD_DIR) / "resumes"


def save_resume(file: UploadFile, user_id: int) -> tuple[str, str]:
    """Validate and store a resume. Returns (stored_path, original_filename)."""
    original = os.path.basename(file.filename or "resume")
    ext = Path(original).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Upload your resume as a PDF, DOC or DOCX file.")

    data = file.file.read()
    max_bytes = settings.MAX_RESUME_MB * 1024 * 1024
    if len(data) == 0:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "The uploaded file is empty.")
    if len(data) > max_bytes:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, f"Resume must be {settings.MAX_RESUME_MB} MB or smaller.")

    RESUME_DIR.mkdir(parents=True, exist_ok=True)
    stored = RESUME_DIR / f"user{user_id}_{uuid.uuid4().hex}{ext}"
    stored.write_bytes(data)
    return str(stored), original


def resolve_file(path: str) -> Path:
    p = Path(path)
    if not p.is_file():
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Resume file not found on the server.")
    return p
