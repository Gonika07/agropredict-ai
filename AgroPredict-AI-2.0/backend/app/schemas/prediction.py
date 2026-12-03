from datetime import datetime
from pydantic import BaseModel, Field


class YieldPredictionRequest(BaseModel):
    state: str = Field(..., min_length=1)
    crop: str = Field(..., min_length=1)
    season: str = Field(..., min_length=1)
    year: int = Field(..., ge=1990, le=2035)
    area: float = Field(..., gt=0, description="Cultivated area in hectares")
    annual_rainfall: float = Field(..., ge=0, description="Annual rainfall in mm")
    fertilizer: float = Field(..., ge=0, description="Fertilizer usage in kg")
    pesticide: float = Field(..., ge=0, description="Pesticide usage in kg")


class YieldPredictionResponse(BaseModel):
    id: int
    state: str
    crop: str
    season: str
    year: int
    area: float
    predicted_yield: float
    estimated_production: float
    model_used: str
    model_version: str
    created_at: datetime

    model_config = {"from_attributes": True}
