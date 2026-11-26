"""SQLAlchemy ORM models for AgroPredict AI."""

from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, Float, Integer, JSON, String

from backend.app.database import Base


class PredictionHistory(Base):
    """Stores every crop yield prediction generated through the platform."""

    __tablename__ = "prediction_history"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    timestamp = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
        index=True,
    )
    state = Column(String(120), nullable=False, index=True)
    crop = Column(String(120), nullable=False, index=True)
    season = Column(String(64), nullable=False, index=True)
    year = Column(Integer, nullable=False, index=True)
    input_parameters = Column(JSON, nullable=False)
    predicted_yield = Column(Float, nullable=False)
    estimated_production = Column(Float, nullable=False)
    model_used = Column(String(100), nullable=False)
