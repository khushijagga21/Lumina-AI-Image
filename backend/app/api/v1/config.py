from fastapi import APIRouter

from app.core.config import get_settings
from app.schemas import PublicConfigResponse
from app.services.inference_service import get_active_image_provider, supports_reference_images

router = APIRouter()


@router.get("/public", response_model=PublicConfigResponse)
async def get_public_config() -> PublicConfigResponse:
    """Non-secret app config for the frontend (image provider status)."""
    settings = get_settings()
    provider = get_active_image_provider()
    return PublicConfigResponse(
        image_provider=provider,
        supports_reference_images=supports_reference_images(provider),
        gemini_configured=bool(settings.gemini_api_key),
        dev_fallback_enabled=settings.image_dev_fallback and not settings.is_production,
    )
