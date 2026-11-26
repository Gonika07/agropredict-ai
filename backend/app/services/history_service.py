"""SQLite CRUD operations and CSV export for prediction history."""

from __future__ import annotations

import csv
import io
import json
from typing import Any

from sqlalchemy import asc, desc, or_
from sqlalchemy.orm import Session

from backend.app.db_models import PredictionHistory


def create_prediction_record(db: Session, prediction_result: dict[str, Any]) -> PredictionHistory:
    """Persist a successful prediction into SQLite."""
    record = PredictionHistory(
        state=prediction_result["state"],
        crop=prediction_result["crop"],
        season=prediction_result["season"],
        year=prediction_result["year"],
        input_parameters=prediction_result["input_parameters"],
        predicted_yield=prediction_result["predicted_yield"],
        estimated_production=prediction_result["estimated_production"],
        model_used=prediction_result["model_used"],
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def list_prediction_history(
    db: Session,
    search: str | None = None,
    state: str | None = None,
    crop: str | None = None,
    season: str | None = None,
    model_used: str | None = None,
    sort_by: str = "timestamp",
    sort_dir: str = "desc",
) -> list[PredictionHistory]:
    """Query prediction history with search, multi-column filtering, and sorting."""
    query = db.query(PredictionHistory)

    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                PredictionHistory.state.ilike(term),
                PredictionHistory.crop.ilike(term),
                PredictionHistory.season.ilike(term),
                PredictionHistory.model_used.ilike(term),
            )
        )

    if state and state != "All":
        query = query.filter(PredictionHistory.state == state)
    if crop and crop != "All":
        query = query.filter(PredictionHistory.crop == crop)
    if season and season != "All":
        query = query.filter(PredictionHistory.season == season)
    if model_used and model_used != "All":
        query = query.filter(PredictionHistory.model_used == model_used)

    sort_column_map = {
        "id": PredictionHistory.id,
        "timestamp": PredictionHistory.timestamp,
        "state": PredictionHistory.state,
        "crop": PredictionHistory.crop,
        "season": PredictionHistory.season,
        "year": PredictionHistory.year,
        "predicted_yield": PredictionHistory.predicted_yield,
        "estimated_production": PredictionHistory.estimated_production,
        "model_used": PredictionHistory.model_used,
    }
    sort_col = sort_column_map.get(sort_by, PredictionHistory.timestamp)
    order_fn = asc if sort_dir.lower() == "asc" else desc
    return query.order_by(order_fn(sort_col)).all()


def delete_prediction_record(db: Session, record_id: int) -> bool:
    """Delete a prediction history record by ID."""
    record = db.query(PredictionHistory).filter(PredictionHistory.id == record_id).first()
    if record is None:
        return False
    db.delete(record)
    db.commit()
    return True


def export_history_csv(records: list[PredictionHistory]) -> str:
    """Serialize prediction history rows into CSV text."""
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(
        [
            "ID",
            "Timestamp (UTC)",
            "State",
            "Crop",
            "Season",
            "Year",
            "Predicted Yield",
            "Estimated Production",
            "Model Used",
            "Input Parameters",
        ]
    )
    for r in records:
        writer.writerow(
            [
                r.id,
                r.timestamp.isoformat() if r.timestamp else "",
                r.state,
                r.crop,
                r.season,
                r.year,
                r.predicted_yield,
                r.estimated_production,
                r.model_used,
                json.dumps(r.input_parameters),
            ]
        )
    return buffer.getvalue()
