import json
from pathlib import Path
from typing import Any, Optional
import joblib
from app.core.config import settings
from app.core.logging import logger


class MLModelManager:
    """Singleton-style manager for loading and caching trained ML pipelines."""

    def __init__(self) -> None:
        self._yield_pipeline: Any = None
        self._yield_metadata: Optional[dict] = None

    @property
    def model_dir(self) -> Path:
        base = Path(settings.MODEL_STORAGE_PATH)
        if not base.is_absolute():
            # Resolve relative to backend/
            base = (Path(__file__).resolve().parents[2] / base).resolve()
        return base

    def get_yield_pipeline(self) -> Any:
        if self._yield_pipeline is None:
            model_path = self.model_dir / "yield" / "best_yield_pipeline.joblib"
            if not model_path.exists():
                raise FileNotFoundError(f"Yield model artifact not found at {model_path}")
            logger.info("Loading yield prediction pipeline from %s", model_path)
            self._yield_pipeline = joblib.load(model_path)
        return self._yield_pipeline

    def get_yield_metadata(self) -> dict:
        if self._yield_metadata is None:
            meta_path = self.model_dir / "yield" / "model_metadata.json"
            if not meta_path.exists():
                raise FileNotFoundError(f"Yield model metadata not found at {meta_path}")
            with open(meta_path, "r", encoding="utf-8") as f:
                self._yield_metadata = json.load(f)
        return self._yield_metadata


ml_manager = MLModelManager()
