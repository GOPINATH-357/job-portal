"""Fill the database with demo recruiters, companies, jobs and candidates.

Run once after configuring .env:   python seed.py
All demo accounts use the password:  Password@123
"""
from pathlib import Path

from sqlalchemy import select

from app.core.database import Base, SessionLocal, engine, ensure_database_exists
from app.core.security import hash_password
from app.models import (
    Application, ApplicationStatus, ApplicationStatusHistory, CandidateProfile, Company,
    EmploymentType as ET, Job, User, UserRole, WorkMode as WM,
)

PASSWORD = "Password@123"

COMPANIES = [
    {
        "recruiter": ("Priya Raman", "priya@nimbuslabs.com"),
        "company": dict(name="Nimbus Labs", industry="Cloud software", company_size="201-500", location="Chennai",
                        website="https://nimbuslabs.example.com", founded_year=2014,
                        description="Nimbus Labs builds cloud infrastructure tooling used by engineering teams across Asia."),
        "jobs": [
            dict(title="Senior Python Developer", skills="Python, FastAPI, MySQL, Docker, AWS", location="Chennai",
                 employment_type=ET.FULL_TIME, work_mode=WM.HYBRID, salary_min=1800000, salary_max=2800000,
                 experience_min=4, experience_max=8, openings=2,
                 description="Design and ship backend services that power our deployment platform. You will own APIs end to end, from schema design to production monitoring.",
                 responsibilities="Build REST APIs with FastAPI\nDesign MySQL schemas and optimise queries\nReview code and mentor juniors"),
            dict(title="React Frontend Engineer", skills="React, JavaScript, TypeScript, CSS", location="Bengaluru",
                 employment_type=ET.FULL_TIME, work_mode=WM.REMOTE, salary_min=1200000, salary_max=2000000,
                 experience_min=2, experience_max=5,
                 description="Build fast, accessible interfaces for our cloud console used by thousands of engineers every day.",
                 responsibilities="Ship features in React\nOwn the component library\nWork closely with design"),
            dict(title="DevOps Intern", skills="Linux, Docker, AWS, Bash", location="Chennai",
                 employment_type=ET.INTERNSHIP, work_mode=WM.ONSITE, salary_min=240000, salary_max=360000,
                 experience_min=0, experience_max=1,
                 description="Six-month internship working alongside our platform team on CI/CD pipelines and cloud automation."),
        ],
    },
    {
        "recruiter": ("Arjun Mehta", "arjun@ledgerly.com"),
        "company": dict(name="Ledgerly", industry="Fintech", company_size="51-200", location="Coimbatore",
                        website="https://ledgerly.example.com", founded_year=2019,
                        description="Ledgerly makes accounting software for small businesses in India."),
        "jobs": [
            dict(title="Java Backend Developer", skills="Java, Spring Boot, PostgreSQL, Microservices", location="Coimbatore",
                 employment_type=ET.FULL_TIME, work_mode=WM.ONSITE, salary_min=900000, salary_max=1500000,
                 experience_min=2, experience_max=6,
                 description="Build the core ledger and invoicing services behind our accounting product."),
            dict(title="Data Analyst (Contract)", skills="SQL, Python, Power BI, Excel", location="Erode",
                 employment_type=ET.CONTRACT, work_mode=WM.HYBRID, salary_min=600000, salary_max=900000,
                 experience_min=1, experience_max=4,
                 description="Twelve-month contract turning product and finance data into dashboards for leadership."),
            dict(title="Part-time UI Designer", skills="Figma, UI Design, Prototyping", location="Remote",
                 employment_type=ET.PART_TIME, work_mode=WM.REMOTE, salary_min=300000, salary_max=500000,
                 experience_min=1,
                 description="Twenty hours a week designing screens and flows for our mobile app."),
        ],
    },
]

CANDIDATES = [
    ("Karthik S", "karthik@example.com", "Python developer, 3 years", "Python, Django, FastAPI, MySQL", "Erode", 3),
    ("Divya R", "divya@example.com", "Frontend engineer who loves accessible UI", "React, JavaScript, CSS, Figma", "Chennai", 2),
]


def run():
    ensure_database_exists()
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if db.scalar(select(User).where(User.email == "priya@nimbuslabs.com")):
            print("Demo data already present. Nothing to do.")
            return

        jobs = []
        for entry in COMPANIES:
            name, email = entry["recruiter"]
            rec = User(full_name=name, email=email, password_hash=hash_password(PASSWORD), role=UserRole.RECRUITER)
            db.add(rec); db.flush()
            company = Company(recruiter_id=rec.id, **entry["company"])
            db.add(company); db.flush()
            for j in entry["jobs"]:
                job = Job(company_id=company.id, **j)
                db.add(job); jobs.append(job)
        db.flush()

        resume_dir = Path("uploads/resumes"); resume_dir.mkdir(parents=True, exist_ok=True)
        candidates = []
        for full_name, email, headline, skills, location, exp in CANDIDATES:
            user = User(full_name=full_name, email=email, password_hash=hash_password(PASSWORD), role=UserRole.CANDIDATE)
            db.add(user); db.flush()
            resume = resume_dir / f"demo_{user.id}.pdf"
            resume.write_bytes(_tiny_pdf(f"{full_name} - Resume"))
            db.add(CandidateProfile(user_id=user.id, headline=headline, skills=skills, location=location,
                                    experience_years=exp, resume_path=str(resume),
                                    resume_filename=f"{full_name.replace(' ', '_')}_Resume.pdf"))
            candidates.append(user)
        db.flush()

        # A couple of applications so dashboards are not empty
        for cand, job, status in [
            (candidates[0], jobs[0], ApplicationStatus.SHORTLISTED),
            (candidates[0], jobs[4], ApplicationStatus.APPLIED),
            (candidates[1], jobs[1], ApplicationStatus.INTERVIEW),
        ]:
            profile = db.scalar(select(CandidateProfile).where(CandidateProfile.user_id == cand.id))
            app = Application(job_id=job.id, candidate_id=cand.id, status=status,
                              resume_path=profile.resume_path, resume_filename=profile.resume_filename,
                              cover_letter="I'd love to bring my experience to your team.")
            db.add(app); db.flush()
            db.add(ApplicationStatusHistory(application_id=app.id, status=ApplicationStatus.APPLIED, note="Application submitted"))
            if status != ApplicationStatus.APPLIED:
                db.add(ApplicationStatusHistory(application_id=app.id, status=status, note="Updated by recruiter"))

        db.commit()
        print("Seeded demo data. Password for every account:", PASSWORD)
        print("Recruiters: priya@nimbuslabs.com, arjun@ledgerly.com")
        print("Candidates: karthik@example.com, divya@example.com")
    finally:
        db.close()


def _tiny_pdf(text: str) -> bytes:
    stream = f"BT /F1 18 Tf 72 720 Td ({text}) Tj ET".encode()
    objs = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
        b"<< /Length " + str(len(stream)).encode() + b" >>stream\n" + stream + b"\nendstream",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    ]
    out, offsets = b"%PDF-1.4\n", []
    for i, o in enumerate(objs, 1):
        offsets.append(len(out)); out += f"{i} 0 obj\n".encode() + o + b"\nendobj\n"
    xref = len(out)
    out += f"xref\n0 {len(objs)+1}\n0000000000 65535 f \n".encode()
    out += b"".join(f"{o:010d} 00000 n \n".encode() for o in offsets)
    out += f"trailer << /Size {len(objs)+1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF".encode()
    return out


if __name__ == "__main__":
    run()
