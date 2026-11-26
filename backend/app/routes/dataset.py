"""Dataset CSV upload endpoint."""

import io
import pandas as pd
from fastapi import APIRouter, File, HTTPException, Query, UploadFile

from backend.app.config import UPLOADED_CSV_PATH
from backend.app.services.analytics_service import clear_analytics_cache
from backend.ml.predict import clear_model_cache
from backend.ml.preprocessing import inspect_and_clean_dataset
from backend.ml.train import train_and_evaluate_all

router = APIRouter(prefix="/dataset", tags=["Dataset"])


@router.post("/upload")
async def upload_dataset(
    file: UploadFile = File(...),
    retrain: bool = Query(default=True, description="Automatically retrain models on the uploaded CSV"),
):
    """Upload a custom Indian crop yield CSV to data/raw/ and optionally retrain all models."""
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only .csv files are supported for dataset upload.")

    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded CSV file is empty.")

    try:
        df = pd.read_csv(io.BytesIO(content))
        bundle = inspect_and_clean_dataset(
            df, source_name=f"Uploaded CSV ({file.filename})", save_cleaned=False
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Unable to parse CSV: {exc}") from exc

    UPLOADED_CSV_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(UPLOADED_CSV_PATH, "wb") as out_file:
        out_file.write(content)

    training_summary = None
    if retrain:
        metadata = train_and_evaluate_all(prefer_uploaded=True)
        clear_model_cache()
        clear_analytics_cache()
        training_summary = {
            "best_model": metadata["best_model"],
            "best_model_metrics": metadata["best_model_metrics"],
        }

    return {
        "status": "uploaded",
        "filename": file.filename,
        "saved_to": str(UPLOADED_CSV_PATH),
        "inspection_report": bundle.inspection_report,
        "retrained": retrain,
        "training_summary": training_summary,
    }
