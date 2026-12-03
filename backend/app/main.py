from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.logging import setup_logging
from app.core.exceptions import AppException, app_exception_handler, unhandled_exception_handler
from app.api.router import api_router
from app.database.base import Base
from app.database.session import engine
from app.models import entities  # noqa: F401

setup_logging()
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.APP_NAME,
    version="2.0.0",
    description="AI-Powered Agricultural Intelligence, Crop Yield Prediction and Smart Farming Platform",
    openapi_url=f"{settings.API_V1_PREFIX}/openapi.json",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_exception_handler(AppException, app_exception_handler)
app.add_exception_handler(Exception, unhandled_exception_handler)

app.include_router(api_router, prefix=settings.API_V1_PREFIX)


@app.get("/", tags=["Root"])
def root():
    return {
        "name": settings.APP_NAME,
        "tagline": "Smart Agriculture Through Machine Learning.",
        "docs": "/docs",
        "health": f"{settings.API_V1_PREFIX}/health",
    }
