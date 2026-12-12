from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from app.core.config import settings
from app.core.database import Base, add_missing_columns, engine, ensure_database_exists
from app.routers import applications, auth, candidates, companies, jobs
import app.models  # noqa: F401  (registers all tables)


@asynccontextmanager
async def lifespan(_: FastAPI):
    ensure_database_exists()
    Base.metadata.create_all(bind=engine)
    add_missing_columns()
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


# ---------------------------------------------------------------------------
# Local deployment: if the React app has been built (frontend/dist), serve it
# from this same server, so the whole portal runs at http://localhost:8000.
# During development (no dist folder) this is skipped and Vite serves the UI.
# ---------------------------------------------------------------------------
FRONTEND_DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"

if (FRONTEND_DIST / "index.html").is_file():
    app.mount("/assets", StaticFiles(directory=FRONTEND_DIST / "assets"), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_frontend(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="Not found")
        requested = (FRONTEND_DIST / full_path).resolve()
        if full_path and requested.is_file() and FRONTEND_DIST in requested.parents:
            return FileResponse(requested)
        # React Router handles every other URL (/jobs, /login, ...)
        return FileResponse(FRONTEND_DIST / "index.html")
