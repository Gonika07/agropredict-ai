"""Health check endpoint."""

from fastapi import APIRouter

from backend.app.config import MODEL_METADATA_PATH

router = APIRouter(tags=["Health"])


@router.get("/health")
def health_check():
    """Verify API availability and whether trained model artifacts exist."""
    return {
        "status": "healthy",
        "service": "AgroPredict AI API",
        "models_ready": MODEL_METADATA_PATH.exists(),
    }
