"""Dashboard statistics, interactive analytics, and CSV export endpoints."""

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import StreamingResponse

from backend.app.services.analytics_service import (
    _apply_filters,
    get_cleaned_dataframe,
    get_dashboard_analytics,
    get_dashboard_stats,
)

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/stats")
def dashboard_stats():
    """Return dataset KPI summary cards and active model status."""
    try:
        return get_dashboard_stats()
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to load dashboard stats: {exc}") from exc


@router.get("/analytics")
def dashboard_analytics(
    state: str | None = Query(default=None),
    crop: str | None = Query(default=None),
    season: str | None = Query(default=None),
    year: int | None = Query(default=None),
):
    """Return filtered aggregations for all Analytics Dashboard Recharts visualizations."""
    try:
        return get_dashboard_analytics(state=state, crop=crop, season=season, year=year)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to compute analytics: {exc}") from exc


@router.get("/export")
def export_dashboard_data(
    state: str | None = Query(default=None),
    crop: str | None = Query(default=None),
    season: str | None = Query(default=None),
    year: int | None = Query(default=None),
):
    """Export filtered agricultural dataset rows as CSV."""
    try:
        df = get_cleaned_dataframe()
        filtered = _apply_filters(df, state=state, crop=crop, season=season, year=year)
        csv_text = filtered.to_csv(index=False)
        return StreamingResponse(
            iter([csv_text]),
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=agropredict_analytics_export.csv"},
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to export dashboard data: {exc}") from exc
