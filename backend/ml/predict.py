"""Inference module loading saved Joblib preprocessing + model pipelines."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from functools import lru_cache
from typing import Any

import joblib
import pandas as pd

from backend.app.config import MODEL_FILE_MAP, MODEL_METADATA_PATH, MODELS_DIR


@lru_cache(maxsize=8)
def _load_pipeline_cached(artifact_name: str, mtime: float):
    return joblib.load(MODELS_DIR / artifact_name)


def load_model_metadata() -> dict[str, Any]:
    """Load persisted model metadata JSON generated during training."""
    if not MODEL_METADATA_PATH.exists():
        raise FileNotFoundError(
            "Model metadata not found. Run model training first via backend/run_training.py or POST /api/models/train."
        )
    with open(MODEL_METADATA_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def clear_model_cache() -> None:
    """Clear LRU cache after retraining models."""
    _load_pipeline_cached.cache_clear()


def predict_crop_yield(
    features: dict[str, Any],
    model_name: str | None = None,
) -> dict[str, Any]:
    """Run inference using the exact saved preprocessing + ML model pipeline."""
    metadata = load_model_metadata()
    selected_model = model_name or metadata["best_model"]

    if selected_model not in MODEL_FILE_MAP:
        raise ValueError(
            f"Unknown model '{selected_model}'. Choose from: {list(MODEL_FILE_MAP.keys())}"
        )

    artifact_name = MODEL_FILE_MAP[selected_model]
    artifact_path = MODELS_DIR / artifact_name
    if not artifact_path.exists():
        raise FileNotFoundError(f"Saved model artifact missing: {artifact_path}")

    pipeline = _load_pipeline_cached(artifact_name, artifact_path.stat().st_mtime)

    active_features: list[str] = metadata["active_features"]
    missing = [col for col in active_features if col not in features or features[col] is None]
    if missing:
        raise ValueError(f"Missing required model input features: {missing}")

    row = {col: features[col] for col in active_features}
    input_df = pd.DataFrame([row])

    raw_pred = float(pipeline.predict(input_df)[0])
    predicted_yield = max(0.0, round(raw_pred, 4))

    area = float(features.get("Area", 0.0))
    estimated_production = round(predicted_yield * area, 4)

    unit = "nuts/hectare" if str(features.get("Crop", "")).strip().lower() == "coconut" else "tonnes/hectare"
    production_unit = "nuts" if unit == "nuts/hectare" else "tonnes"

    return {
        "state": str(features.get("State", "")),
        "crop": str(features.get("Crop", "")),
        "season": str(features.get("Season", "")),
        "year": int(features.get("Year", 0)),
        "area": area,
        "predicted_yield": predicted_yield,
        "estimated_production": estimated_production,
        "yield_unit": unit,
        "production_unit": production_unit,
        "model_used": selected_model,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "input_parameters": row,
    }
