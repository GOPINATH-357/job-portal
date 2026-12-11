from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.core.database import Base, engine, ensure_database_exists
from app.routers import applications, auth, candidates, companies, jobs
import app.models  # noqa: F401  (registers all tables)


@asynccontextmanager
async def lifespan(_: FastAPI):
    ensure_database_exists()
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title=settings.APP_NAME,
    description="Job portal with separate workflows for candidates and recruiters.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"],
)


@app.exception_handler(RequestValidationError)
async def validation_handler(_: Request, exc: RequestValidationError):
    """Return the first validation problem as a readable message."""
    err = exc.errors()[0]
    field = ".".join(str(p) for p in err.get("loc", [])[1:])
    msg = err.get("msg", "Invalid input").replace("Value error, ", "")
    return JSONResponse(status_code=422, content={"detail": f"{field}: {msg}" if field else msg})


app.include_router(auth.router)
app.include_router(candidates.router)
app.include_router(companies.router)
app.include_router(jobs.router)
app.include_router(applications.router)


@app.get("/api/health", tags=["Health"])
def health():
    return {"status": "ok"}
