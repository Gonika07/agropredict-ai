from pathlib import Path
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session
from app.api.dependencies import get_current_user
from app.core.config import settings
from app.database.session import get_db
from app.models.entities import DiseaseDetectionRecord, User

router = APIRouter(prefix="/disease-detection", tags=["Plant Disease Detection"])

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB


@router.post("/analyze")
async def analyze_leaf_image(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type '{ext}'. Allowed: {', '.join(ALLOWED_EXTENSIONS)}",
        )

    content = await file.read()
    if len(content) > MAX_FILE_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Image exceeds 5 MB size limit.",
        )

    model_path = Path(settings.MODEL_STORAGE_PATH) / "disease" / "plant_disease_model.pt"
    if not model_path.exists():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Plant disease vision model weights are not yet deployed. Train or place 'plant_disease_model.pt' in ml/models/disease/.",
        )

    return {"status": "ready"}


@router.get("/history")
def get_disease_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    records = (
        db.query(DiseaseDetectionRecord)
        .filter(DiseaseDetectionRecord.user_id == current_user.id)
        .order_by(DiseaseDetectionRecord.created_at.desc())
        .limit(50)
        .all()
    )
    return [
        {
            "id": r.id,
            "filename": r.filename,
            "predicted_class": r.predicted_class,
            "confidence": r.confidence,
            "is_inconclusive": r.is_inconclusive,
            "created_at": r.created_at,
        }
        for r in records
    ]
