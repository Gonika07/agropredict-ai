"""Crop yield prediction endpoint."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.schemas import PredictRequest, PredictResponse
from backend.app.services.history_service import create_prediction_record
from backend.ml.predict import predict_crop_yield

router = APIRouter(tags=["Prediction"])

ACADEMIC_DISCLAIMER = (
    "AgroPredict AI is an academic machine learning prototype. Predictions are estimates based on "
    "historical training data and should not be treated as guaranteed agricultural outcomes."
)


@router.post("/predict", response_model=PredictResponse)
def run_prediction(payload: PredictRequest, db: Session = Depends(get_db)):
    """Run trained preprocessing + ML pipeline and persist the prediction to SQLite."""
    raw_features = {
        "State": payload.state,
        "Crop": payload.crop,
        "Season": payload.season,
        "Year": payload.year,
        "Area": payload.area,
        "Annual_Rainfall": payload.annual_rainfall,
        "Fertilizer": payload.fertilizer,
        "Pesticide": payload.pesticide,
        "Temperature": payload.temperature,
        "Soil_pH": payload.soil_ph,
        "Nitrogen": payload.nitrogen,
        "Phosphorus": payload.phosphorus,
        "Potassium": payload.potassium,
    }

    try:
        result = predict_crop_yield(raw_features, model_name=payload.model_name)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Prediction inference failed: {exc}") from exc

    record = create_prediction_record(db, result)

    return PredictResponse(
        prediction_id=record.id,
        timestamp=record.timestamp,
        state=result["state"],
        crop=result["crop"],
        season=result["season"],
        year=result["year"],
        area=result["area"],
        predicted_yield=result["predicted_yield"],
        estimated_production=result["estimated_production"],
        yield_unit=result["yield_unit"],
        production_unit=result["production_unit"],
        model_used=result["model_used"],
        input_parameters=result["input_parameters"],
        disclaimer=ACADEMIC_DISCLAIMER,
    )
