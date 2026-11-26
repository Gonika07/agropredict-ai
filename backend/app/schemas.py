"""Pydantic request and response schemas for AgroPredict AI."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field


class PredictRequest(BaseModel):
    """Input schema for crop yield prediction."""

    state: str = Field(..., min_length=1, description="Indian state or union territory")
    crop: str = Field(..., min_length=1, description="Crop name")
    season: str = Field(..., min_length=1, description="Agricultural season")
    year: int = Field(..., ge=1950, le=2050, description="Agricultural year")
    area: float = Field(..., gt=0, description="Cultivated area in hectares")
    annual_rainfall: float = Field(..., ge=0, description="Annual rainfall in mm")
    fertilizer: float = Field(..., ge=0, description="Fertilizer usage in tonnes")
    pesticide: float = Field(..., ge=0, description="Pesticide usage in tonnes")
    temperature: float | None = Field(default=None, description="Optional average temperature (°C)")
    soil_ph: float | None = Field(default=None, ge=0, le=14, description="Optional soil pH")
    nitrogen: float | None = Field(default=None, ge=0, description="Optional soil nitrogen")
    phosphorus: float | None = Field(default=None, ge=0, description="Optional soil phosphorus")
    potassium: float | None = Field(default=None, ge=0, description="Optional soil potassium")
    model_name: str | None = Field(default=None, description="Optional ML algorithm override")


class PredictResponse(BaseModel):
    """Prediction output plus persisted database record ID."""

    prediction_id: int
    timestamp: datetime
    state: str
    crop: str
    season: str
    year: int
    area: float
    predicted_yield: float
    estimated_production: float
    yield_unit: str
    production_unit: str
    model_used: str
    input_parameters: dict[str, Any]
    disclaimer: str


class HistoryRecordOut(BaseModel):
    """Serialized prediction history row."""

    id: int
    timestamp: datetime
    state: str
    crop: str
    season: str
    year: int
    input_parameters: dict[str, Any]
    predicted_yield: float
    estimated_production: float
    model_used: str

    class Config:
        from_attributes = True


class TrainRequest(BaseModel):
    """Optional parameters for triggering model retraining."""

    prefer_uploaded: bool = Field(
        default=False,
        description="Whether to train using an uploaded CSV in data/raw/uploaded_dataset.csv if present.",
    )
