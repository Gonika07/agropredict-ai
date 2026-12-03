from typing import List
import pandas as pd
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.api.dependencies import get_current_user
from app.database.session import get_db
from app.models.entities import PredictionHistory, User
from app.schemas.prediction import YieldPredictionRequest, YieldPredictionResponse
from app.services.ml_loader import ml_manager

router = APIRouter(prefix="/predictions", tags=["Crop Yield Predictions"])


@router.post("/yield", response_model=YieldPredictionResponse, status_code=status.HTTP_201_CREATED)
def predict_yield(
    payload: YieldPredictionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        pipeline = ml_manager.get_yield_pipeline()
        metadata = ml_manager.get_yield_metadata()
    except FileNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"ML model unavailable: {exc}",
        )

    input_df = pd.DataFrame([{
        "State": payload.state,
        "Crop": payload.crop,
        "Season": payload.season,
        "Year": payload.year,
        "Area": payload.area,
        "Annual_Rainfall": payload.annual_rainfall,
        "Fertilizer": payload.fertilizer,
        "Pesticide": payload.pesticide,
    }])

    predicted_yield = max(0.0, float(pipeline.predict(input_df)[0]))
    estimated_production = predicted_yield * payload.area

    record = PredictionHistory(
        user_id=current_user.id,
        state=payload.state,
        crop=payload.crop,
        season=payload.season,
        year=payload.year,
        area=payload.area,
        annual_rainfall=payload.annual_rainfall,
        fertilizer=payload.fertilizer,
        pesticide=payload.pesticide,
        predicted_yield=round(predicted_yield, 4),
        estimated_production=round(estimated_production, 4),
        model_used=metadata.get("best_algorithm", "Random Forest Regressor"),
        model_version=metadata.get("version", "2.0.0"),
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return YieldPredictionResponse.model_validate(record)


@router.get("/history", response_model=List[YieldPredictionResponse])
def get_prediction_history(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    records = (
        db.query(PredictionHistory)
        .filter(PredictionHistory.user_id == current_user.id)
        .order_by(PredictionHistory.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )
    return [YieldPredictionResponse.model_validate(r) for r in records]


@router.get("/{prediction_id}", response_model=YieldPredictionResponse)
def get_prediction_detail(
    prediction_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    record = (
        db.query(PredictionHistory)
        .filter(PredictionHistory.id == prediction_id, PredictionHistory.user_id == current_user.id)
        .first()
    )
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prediction not found")
    return YieldPredictionResponse.model_validate(record)


@router.delete("/{prediction_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_prediction(
    prediction_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    record = (
        db.query(PredictionHistory)
        .filter(PredictionHistory.id == prediction_id, PredictionHistory.user_id == current_user.id)
        .first()
    )
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prediction not found")
    db.delete(record)
    db.commit()
