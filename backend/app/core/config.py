from functools import lru_cache
from typing import List

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = "Lumina API"
    app_env: str = "development"
    debug: bool = False
    api_v1_prefix: str = "/api/v1"
    secret_key: str = Field(default="dev-secret-key-change-me!!", min_length=16)

    cors_origins: str = "http://localhost:5173"

    database_url: str = Field(
        default="sqlite+aiosqlite:///./lumina_local.db",
        description="Async SQLAlchemy database URL",
    )

    clerk_secret_key: str = ""
    clerk_publishable_key: str = ""
    clerk_jwks_url: str = ""
    clerk_webhook_secret: str = ""

    supabase_url: str = ""
    supabase_service_key: str = ""
    supabase_storage_bucket: str = "uploads"

    redis_url: str = "redis://localhost:6379/0"

    ai_inference_url: str = ""
    ai_inference_api_key: str = ""

    openai_api_key: str = ""
    openai_image_model: str = "dall-e-3"

    gemini_api_key: str = ""
    gemini_image_model: str = "gemini-2.5-flash-image"
    image_dev_fallback: bool = True

    stripe_secret_key: str = ""
    stripe_webhook_secret: str = ""
    stripe_price_id_pro: str = ""
    stripe_price_id_enterprise: str = ""

    frontend_url: str = "http://localhost:5173"
    backend_public_url: str = "http://localhost:8080"

    max_upload_size_mb: int = 10
    max_reference_photos: int = 10
    free_monthly_credits: int = 5
    dev_trust_clerk_headers: bool = True

    @property
    def cors_origin_list(self) -> List[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def max_upload_size_bytes(self) -> int:
        return self.max_upload_size_mb * 1024 * 1024

    @property
    def is_production(self) -> bool:
        return self.app_env == "production"


@lru_cache
def get_settings() -> Settings:
    return Settings()
