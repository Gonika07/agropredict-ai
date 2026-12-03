from fastapi import APIRouter, HTTPException, status
from app.services.ml_loader import ml_manager

router = APIRouter(prefix="/models", tags=["Machine Learning Models"])


@router.get("/performance")
def get_model_performance():
    try:
        meta = ml_manager.get_yield_metadata()
    except FileNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc))
    return {
        "best_algorithm": meta.get("best_algorithm"),
        "version": meta.get("version"),
        "trained_at": meta.get("trained_at"),
        "dataset": meta.get("dataset"),
        "evaluation_results": meta.get("evaluation_results", []),
    }


@router.get("/feature-importance")
def get_feature_importance():
    try:
        meta = ml_manager.get_yield_metadata()
    except FileNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc))
    return {
        "model": meta.get("best_algorithm"),
        "feature_importances": meta.get("feature_importances", []),
    }


@router.get("/registry")
def get_model_registry():
    try:
        meta = ml_manager.get_yield_metadata()
    except FileNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc))
    return {
        "models": [
            {
                "model_name": meta.get("model_name"),
                "best_algorithm": meta.get("best_algorithm"),
                "version": meta.get("version"),
                "trained_at": meta.get("trained_at"),
                "dataset": meta.get("dataset"),
                "train_samples": meta.get("train_samples"),
                "val_samples": meta.get("val_samples"),
                "test_samples": meta.get("test_samples"),
                "features": meta.get("features"),
                "allowed_values": meta.get("allowed_values"),
                "artifact_path": meta.get("artifact_path"),
            }
        ]
    }
