"""Model performance, feature importance, and training endpoints."""

from fastapi import APIRouter, Body, HTTPException

from backend.app.schemas import TrainRequest
from backend.app.services.analytics_service import clear_analytics_cache
from backend.ml.predict import clear_model_cache, load_model_metadata
from backend.ml.train import train_and_evaluate_all

router = APIRouter(prefix="/models", tags=["Models"])


@router.get("/performance")
def get_models_performance():
    """Return evaluation metrics, diagnostics, split info, and feature schema for all 3 models."""
    try:
        metadata = load_model_metadata()
        return {
            "trained_at": metadata["trained_at"],
            "dataset_source": metadata["dataset_source"],
            "dataset_records": metadata["dataset_records"],
            "split_info": metadata["split_info"],
            "best_model": metadata["best_model"],
            "best_model_metrics": metadata["best_model_metrics"],
            "active_features": metadata["active_features"],
            "engineered_features": metadata["engineered_features"],
            "missing_optional_features": metadata["missing_optional_features"],
            "feature_schema": metadata["feature_schema"],
            "inspection_report": metadata["inspection_report"],
            "models": metadata["models"],
        }
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to load model performance: {exc}") from exc


@router.get("/feature-importance")
def get_feature_importance():
    """Return Random Forest feature importance and permutation importance explainability data."""
    try:
        metadata = load_model_metadata()
        return {
            "trained_at": metadata["trained_at"],
            "active_features": metadata["active_features"],
            "missing_optional_features": metadata["missing_optional_features"],
            **metadata["feature_importance"],
        }
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to load feature importance: {exc}") from exc


@router.post("/train")
def retrain_models(payload: TrainRequest = Body(default=TrainRequest())):
    """Run data preprocessing, training, evaluation, and artifact serialization."""
    try:
        metadata = train_and_evaluate_all(prefer_uploaded=payload.prefer_uploaded)
        clear_model_cache()
        clear_analytics_cache()
        return {
            "status": "trained",
            "trained_at": metadata["trained_at"],
            "dataset_source": metadata["dataset_source"],
            "dataset_records": metadata["dataset_records"],
            "best_model": metadata["best_model"],
            "best_model_metrics": metadata["best_model_metrics"],
            "models": [
                {"algorithm": m["algorithm"], "metrics": m["metrics"]}
                for m in metadata["models"]
            ],
        }
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Model training failed: {exc}") from exc
