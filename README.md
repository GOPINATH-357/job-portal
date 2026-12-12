# Hirebase — Job Portal

A job portal with **separate workflows for job seekers and employers**, built for the Patton Labs project assignment.

| Layer | Technology |
|---|---|
| Backend | Python 3.10+, FastAPI, SQLAlchemy 2 |
| Database | MySQL 8 |
| Authentication | JWT (Bearer tokens), bcrypt password hashing |
| Frontend | React 18 (Vite), React Router, Axios |
| Source code | Git |

---

## Requirements coverage

| # | Required feature | Where it lives |
|---|---|---|
| 1 | Candidate and recruiter registration | `POST /api/auth/register` (role-based) · `Register.jsx` role switch |
| 2 | Recruiter company profiles | `GET/PUT /api/companies/me`, public `GET /api/companies/{id}` · `CompanyProfile.jsx`, `CompanyPage.jsx` |
| 3 | Job posting and editing | `POST /api/jobs`, `PUT /api/jobs/{id}`, open/close, delete · `JobForm.jsx`, `RecruiterJobs.jsx` |
| 4 | Job search by skill, location, salary, employment type | `GET /api/jobs?skill=&location=&salary_min=&employment_type=` (+ keyword, work mode, experience, sort, pagination) · `Jobs.jsx` |
| 5 | Resume upload | `POST /api/candidates/me/resume` (PDF/DOC/DOCX, max 5 MB, drag & drop) · `CandidateProfile.jsx` |
| 6 | Applying for jobs | `POST /api/applications` (resume snapshot + cover letter, duplicate protection) · `JobDetail.jsx` |
| 7 | Application-status tracking | `GET /api/applications/me` with full status history · `MyApplications.jsx` (stage pipeline + timeline) |
| 8 | Recruiter dashboard for reviewing applications | `GET /api/recruiter/dashboard`, applicant list, resume view, stage changes with notes · `RecruiterDashboard.jsx`, `JobApplicants.jsx` |

**Extra touches:** skill-match highlighting for recruiters, application auto-moves to *Under review* when the recruiter opens the resume, candidates can withdraw, role-based route guards on both API and UI, responsive layout down to mobile.

### Application lifecycle

```
APPLIED → UNDER_REVIEW → SHORTLISTED → INTERVIEW → OFFERED → HIRED
            (any stage) → REJECTED          (candidate) → WITHDRAWN
```
Every change is stored in `application_status_history`, so the candidate sees a dated timeline.

---

## Project structure

```
job-portal/
├── backend/
│   ├── app/
│   │   ├── main.py               # FastAPI app, CORS, router registration, startup table creation
│   │   ├── core/
│   │   │   ├── config.py         # Settings from .env
│   │   │   ├── database.py       # SQLAlchemy engine/session, auto-creates the MySQL database
│   │   │   ├── security.py       # bcrypt hashing, JWT create/decode
│   │   │   └── deps.py           # get_current_user, require_candidate, require_recruiter
│   │   ├── models/               # MySQL tables (SQLAlchemy ORM)
│   │   │   ├── enums.py          # UserRole, EmploymentType, WorkMode, ApplicationStatus
│   │   │   ├── user.py
│   │   │   ├── candidate.py      # CandidateProfile (skills, resume)
│   │   │   ├── company.py
│   │   │   ├── job.py
│   │   │   └── application.py    # Application + ApplicationStatusHistory
│   │   ├── schemas/              # Pydantic request/response models + validation
│   │   ├── routers/              # API endpoints
│   │   │   ├── auth.py
│   │   │   ├── candidates.py
│   │   │   ├── companies.py
│   │   │   ├── jobs.py
│   │   │   └── applications.py
│   │   └── services/
│   │       ├── storage.py        # Resume validation & file storage
│   │       └── applications.py   # Status changes + recruiter view mapping
│   ├── sql/schema.sql            # Full MySQL DDL (optional, tables auto-create)
│   ├── uploads/resumes/          # Uploaded resumes
│   ├── seed.py                   # Demo data
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── api/client.js         # Axios instance, JWT interceptor, protected file download
    │   ├── context/              # AuthContext (JWT session), ToastContext
    │   ├── components/           # Navbar, ProtectedRoute, JobCard, StatusPipeline, SkillInput…
    │   ├── pages/
    │   │   ├── Landing, Login, Register, Jobs, JobDetail, CompanyPage
    │   │   ├── candidate/        # CandidateProfile, MyApplications
    │   │   └── recruiter/        # RecruiterDashboard, RecruiterJobs, JobForm, JobApplicants, CompanyProfile
    │   ├── utils/format.js       # Labels, salary/date formatting
    │   └── styles.css
    └── package.json
```

---

## Database (MySQL)

```
users ─┬─< candidate_profiles (1:1)
       ├─< companies (1:1, recruiter) ─< jobs ─< applications >─ users (candidate)
       │                                              └─< application_status_history
```

- `applications` has a unique key on `(job_id, candidate_id)` — a candidate can apply once per job.
- Indexes on searchable columns: `jobs.title`, `jobs.location`, `jobs.employment_type`, `jobs.is_active`, `jobs.created_at`.

---

## Run locally

**Windows shortcut:** double-click `setup.bat` once (installs everything, creates `.env`, loads demo data), then `start.bat` to launch backend + frontend and open the browser. `stop.bat` shuts both down. The manual steps are below.

### Prerequisites
- Python 3.10+
- Node.js 18+
- MySQL 8 running locally

### 1. Backend

```bash
cd backend
python -m venv venv
# Windows: venv\Scripts\activate     macOS/Linux: source venv/bin/activate
pip install -r requirements.txt

cp .env.example .env        # Windows: copy .env.example .env
# edit .env → set DB_PASSWORD and a long random JWT_SECRET

python seed.py              # optional: demo data (also creates DB + tables)
uvicorn app.main:app --reload --port 8000
```

The `job_portal` database and all tables are created automatically on startup. To create them by hand instead: `mysql -u root -p < sql/schema.sql`.

API docs (Swagger): **http://localhost:8000/docs**

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**. If the API runs elsewhere, create `frontend/.env` with `VITE_API_URL=http://your-host:8000/api`.

### Demo accounts (after `python seed.py`)

Password for all: `Password@123`

| Role | Email |
|---|---|
| Recruiter (Nimbus Labs) | priya@nimbuslabs.com |
| Recruiter (Ledgerly) | arjun@ledgerly.com |
| Candidate | karthik@example.com |
| Candidate | divya@example.com |

---

## API reference

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register candidate or recruiter (recruiter needs `company_name`) |
| POST | `/api/auth/login` | Public | Returns JWT + user |
| GET | `/api/auth/me` | Any user | Current user |
| GET/PUT | `/api/candidates/me/profile` | Candidate | View / update profile & skills |
| POST/GET | `/api/candidates/me/resume` | Candidate | Upload / download own resume |
| GET/PUT | `/api/companies/me` | Recruiter | View / update company profile |
| GET | `/api/companies` · `/api/companies/industries` | Public | Company directory with search and industry filter |
| GET | `/api/companies/{id}` · `/api/companies/{id}/jobs` | Public | Company page and open roles |
| GET | `/api/jobs` | Public | Search: `q, skill, location, salary_min, employment_type[], work_mode[], experience, sort, page, size` |
| GET | `/api/jobs/{id}` | Public | Job detail (+ `has_applied` when signed in as candidate) |
| GET | `/api/jobs/mine` | Recruiter | Own jobs with applicant counts |
| POST / PUT / DELETE | `/api/jobs`, `/api/jobs/{id}` | Recruiter (owner) | Create / edit / delete job |
| PATCH | `/api/jobs/{id}/toggle` | Recruiter (owner) | Open or close applications |
| POST | `/api/applications` | Candidate | Apply (`job_id`, `cover_letter`) |
| GET | `/api/applications/me` | Candidate | Track applications + history |
| PATCH | `/api/applications/{id}/withdraw` | Candidate | Withdraw |
| GET | `/api/recruiter/dashboard` | Recruiter | Stats by stage + recent applicants |
| GET | `/api/recruiter/jobs/{job_id}/applications` | Recruiter (owner) | Applicants for a job |
| PATCH | `/api/recruiter/applications/{id}/status` | Recruiter (owner) | Change stage, add note |
| GET | `/api/applications/{id}/resume` | Owner candidate / job's recruiter | Download submitted resume |

### Security
- Passwords hashed with bcrypt; JWT signed with `JWT_SECRET` (HS256), 24-hour expiry.
- Role checks on every protected endpoint (`require_candidate`, `require_recruiter`) and ownership checks for jobs/applications — recruiters only see their own company's applicants.
- Resume uploads restricted by extension and size; stored with random filenames; served only through authenticated endpoints.

---

## Deploying to AWS (optional)

- **Database:** Amazon RDS for MySQL → put its endpoint in `DB_HOST`.
- **Backend:** EC2 (or Elastic Beanstalk) running `uvicorn app.main:app --host 0.0.0.0 --port 8000` behind Nginx; set `CORS_ORIGINS` to the frontend URL.
- **Frontend:** `npm run build` → upload `frontend/dist` to S3 + CloudFront, with `VITE_API_URL` pointing to the backend.
- **Resumes:** for production, swap `services/storage.py` to write to S3.
