from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session
from app.api.dependencies import get_current_user
from app.database.session import get_db
from app.models.entities import PredictionHistory, User
from app.services.ml_loader import ml_manager

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/stats")
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    total_predictions = (
        db.query(func.count(PredictionHistory.id))
        .filter(PredictionHistory.user_id == current_user.id)
        .scalar()
        or 0
    )
    avg_yield = (
        db.query(func.avg(PredictionHistory.predicted_yield))
        .filter(PredictionHistory.user_id == current_user.id)
        .scalar()
    )
    try:
        meta = ml_manager.get_yield_metadata()
        best_model = meta.get("best_algorithm", "N/A")
        dataset_samples = (meta.get("train_samples", 0) or 0) + (meta.get("val_samples", 0) or 0) + (meta.get("test_samples", 0) or 0)
    except FileNotFoundError:
        best_model = "Not trained"
        dataset_samples = 0

    return {
        "total_predictions": total_predictions,
        "average_predicted_yield": round(float(avg_yield), 4) if avg_yield is not None else 0.0,
        "active_model": best_model,
        "dataset_records": dataset_samples,
    }


@router.get("/analytics")
def get_dashboard_analytics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    recent = (
        db.query(PredictionHistory)
        .filter(PredictionHistory.user_id == current_user.id)
        .order_by(PredictionHistory.created_at.desc())
        .limit(10)
        .all()
    )
    return {
        "recent_predictions": [
            {
                "id": r.id,
                "crop": r.crop,
                "state": r.state,
                "season": r.season,
                "year": r.year,
                "predicted_yield": r.predicted_yield,
                "estimated_production": r.estimated_production,
                "created_at": r.created_at.isoformat(),
            }
            for r in recent
        ]
    }
