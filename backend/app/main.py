"""Main FastAPI application for AgroPredict AI."""

from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from backend.app.config import BASE_DIR
from backend.app.database import Base, engine
from backend.app.routes import dashboard, dataset, health, history, models, predict


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize SQLite tables on startup."""
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="AgroPredict AI API",
    description=(
        "REST API for AgroPredict AI: Indian Crop Yield Prediction, Agricultural Analytics, "
        "ML Model Comparison, Feature Importance Explainability, and SQLite Prediction History."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, prefix="/api")
app.include_router(dashboard.router, prefix="/api")
app.include_router(predict.router, prefix="/api")
app.include_router(models.router, prefix="/api")
app.include_router(history.router, prefix="/api")
app.include_router(dataset.router, prefix="/api")

# Serve built React frontend in single-service production deployments (Docker / Render / HF Spaces)
FRONTEND_DIST_DIR = BASE_DIR / "frontend" / "dist"
if FRONTEND_DIST_DIR.exists():
    assets_dir = FRONTEND_DIST_DIR / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="frontend-assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_spa(full_path: str):
        if full_path == "api" or full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API endpoint not found")
        candidate = FRONTEND_DIST_DIR / full_path
        if full_path and candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(FRONTEND_DIST_DIR / "index.html")
