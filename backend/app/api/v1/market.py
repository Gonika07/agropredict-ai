import httpx
from fastapi import APIRouter, HTTPException, Query, status
from app.core.config import settings

router = APIRouter(prefix="/market", tags=["Market Intelligence"])

AGMARKNET_RESOURCE_URL = "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070"


@router.get("/prices")
async def get_market_prices(
    commodity: str = Query(default="Rice"),
    state: str = Query(default=""),
    limit: int = Query(default=20, ge=1, le=100),
):
    """Fetch agricultural market prices in INR from data.gov.in AGMARKNET."""
    if not settings.MARKET_API_KEY:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Market data service is awaiting configuration (MARKET_API_KEY not set).",
        )

    params = {
        "api-key": settings.MARKET_API_KEY,
        "format": "json",
        "limit": limit,
        "filters[commodity]": commodity,
    }
    if state:
        params["filters[state]"] = state

    async with httpx.AsyncClient(timeout=12.0) as client:
        try:
            res = await client.get(AGMARKNET_RESOURCE_URL, params=params)
            res.raise_for_status()
            data = res.json()
            return {
                "currency": "INR",
                "source": "AGMARKNET / data.gov.in",
                "records": data.get("records", []),
            }
        except httpx.HTTPError as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f"Market data provider unavailable: {exc}",
            )
