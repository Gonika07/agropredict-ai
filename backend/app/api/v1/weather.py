import httpx
from fastapi import APIRouter, HTTPException, Query, status

router = APIRouter(prefix="/weather", tags=["Weather Intelligence"])

GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search"
FORECAST_URL = "https://api.open-meteo.com/v1/forecast"


@router.get("/current")
async def get_current_weather(location: str = Query(..., min_length=2)):
    """Fetch real-time weather and farming context from Open-Meteo."""
    async with httpx.AsyncClient(timeout=10.0) as client:
        try:
            geo_res = await client.get(GEOCODING_URL, params={"name": location, "count": 1})
            geo_res.raise_for_status()
            geo_data = geo_res.json()
            results = geo_data.get("results")
            if not results:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Location '{location}' not found")

            place = results[0]
            lat, lon = place["latitude"], place["longitude"]

            wx_res = await client.get(
                FORECAST_URL,
                params={
                    "latitude": lat,
                    "longitude": lon,
                    "current": "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m",
                    "timezone": "auto",
                },
            )
            wx_res.raise_for_status()
            wx_data = wx_res.json()
            current = wx_data.get("current", {})

            precip = current.get("precipitation", 0.0)
            humidity = current.get("relative_humidity_2m", 0.0)
            advice = (
                "Active rainfall detected; delay irrigation and monitor drainage."
                if precip > 1.0
                else "Low precipitation; schedule standard irrigation based on soil moisture."
            )

            return {
                "location": f"{place.get('name')}, {place.get('country', '')}".strip(", "),
                "latitude": lat,
                "longitude": lon,
                "timestamp": current.get("time"),
                "temperature_c": current.get("temperature_2m"),
                "humidity_pct": humidity,
                "precipitation_mm": precip,
                "wind_speed_kmh": current.get("wind_speed_10m"),
                "farming_advice": advice,
                "provider": "Open-Meteo",
            }
        except httpx.HTTPError as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f"Weather provider unavailable: {exc}",
            )


@router.get("/forecast")
async def get_weather_forecast(location: str = Query(..., min_length=2)):
    """Fetch 7-day agricultural weather forecast from Open-Meteo."""
    async with httpx.AsyncClient(timeout=10.0) as client:
        try:
            geo_res = await client.get(GEOCODING_URL, params={"name": location, "count": 1})
            geo_res.raise_for_status()
            results = geo_res.json().get("results")
            if not results:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Location '{location}' not found")

            place = results[0]
            wx_res = await client.get(
                FORECAST_URL,
                params={
                    "latitude": place["latitude"],
                    "longitude": place["longitude"],
                    "daily": "temperature_2m_max,temperature_2m_min,precipitation_sum",
                    "timezone": "auto",
                },
            )
            wx_res.raise_for_status()
            daily = wx_res.json().get("daily", {})
            days = [
                {
                    "date": d,
                    "temp_max_c": tmax,
                    "temp_min_c": tmin,
                    "precipitation_mm": pr,
                }
                for d, tmax, tmin, pr in zip(
                    daily.get("time", []),
                    daily.get("temperature_2m_max", []),
                    daily.get("temperature_2m_min", []),
                    daily.get("precipitation_sum", []),
                )
            ]
            return {
                "location": f"{place.get('name')}, {place.get('country', '')}".strip(", "),
                "forecast": days,
                "provider": "Open-Meteo",
            }
        except httpx.HTTPError as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f"Weather provider unavailable: {exc}",
            )
