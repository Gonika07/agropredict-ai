"""Prediction history endpoints (list, delete, export CSV)."""

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.schemas import HistoryRecordOut
from backend.app.services.history_service import (
    delete_prediction_record,
    export_history_csv,
    list_prediction_history,
)

router = APIRouter(prefix="/history", tags=["History"])


@router.get("", response_model=list[HistoryRecordOut])
def get_history(
    q: str | None = Query(default=None, description="Search across state, crop, season, model"),
    state: str | None = Query(default=None),
    crop: str | None = Query(default=None),
    season: str | None = Query(default=None),
    model_used: str | None = Query(default=None),
    sort_by: str = Query(default="timestamp"),
    sort_dir: str = Query(default="desc"),
    db: Session = Depends(get_db),
):
    """Retrieve stored prediction records with search, filtering, and sorting."""
    return list_prediction_history(
        db=db,
        search=q,
        state=state,
        crop=crop,
        season=season,
        model_used=model_used,
        sort_by=sort_by,
        sort_dir=sort_dir,
    )


@router.get("/export")
def export_history(
    q: str | None = Query(default=None),
    state: str | None = Query(default=None),
    crop: str | None = Query(default=None),
    season: str | None = Query(default=None),
    model_used: str | None = Query(default=None),
    db: Session = Depends(get_db),
):
    """Export matching prediction history records to CSV."""
    records = list_prediction_history(
        db=db,
        search=q,
        state=state,
        crop=crop,
        season=season,
        model_used=model_used,
    )
    csv_content = export_history_csv(records)
    return StreamingResponse(
        iter([csv_content]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=agropredict_prediction_history.csv"},
    )


@router.delete("/{record_id}")
def remove_history_record(record_id: int, db: Session = Depends(get_db)):
    """Delete a prediction history record by ID."""
    deleted = delete_prediction_record(db, record_id)
    if not deleted:
        raise HTTPException(status_code=404, detail=f"Prediction record {record_id} not found.")
    return {"status": "deleted", "id": record_id}
