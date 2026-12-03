from fastapi import APIRouter
from app.api.v1 import (
    admin,
    authentication,
    chatbot,
    dashboard,
    disease_detection,
    health,
    market,
    models,
    predictions,
    weather,
)

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(authentication.router)
api_router.include_router(predictions.router)
api_router.include_router(models.router)
api_router.include_router(dashboard.router)
api_router.include_router(weather.router)
api_router.include_router(market.router)
api_router.include_router(chatbot.router)
api_router.include_router(disease_detection.router)
api_router.include_router(admin.router)
