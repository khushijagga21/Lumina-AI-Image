import structlog
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from app.api.router import api_router
from app.core.config import get_settings
from app.db.session import init_db
from app.services.storage_service import LOCAL_STORAGE_ROOT

settings = get_settings()
logger = structlog.get_logger()


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("starting", app=settings.app_name, env=settings.app_env)
    await init_db()
    yield
    logger.info("shutting_down")


app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    docs_url="/docs" if not settings.is_production else None,
    redoc_url="/redoc" if not settings.is_production else None,
    lifespan=lifespan,
)

if settings.is_production:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
else:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_origin_regex=r"http://(localhost|127\.0\.0\.1):\d+",
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["*"],
    )


@app.exception_handler(ValueError)
async def value_error_handler(_: Request, exc: ValueError) -> JSONResponse:
    return JSONResponse(status_code=400, content={"detail": str(exc)})


@app.get("/health")
async def health() -> dict:
    from app.services.inference_service import get_active_image_provider

    return {
        "status": "ok",
        "service": settings.app_name,
        "image_provider": get_active_image_provider(),
    }


@app.get("/")
async def root() -> dict:
    return {"message": settings.app_name, "docs": "/docs"}


app.include_router(api_router, prefix=settings.api_v1_prefix)

if not settings.is_production:
    for bucket in ("uploads", "generations"):
        media_dir = LOCAL_STORAGE_ROOT / bucket
        media_dir.mkdir(parents=True, exist_ok=True)
        app.mount(
            f"{settings.api_v1_prefix}/media/{bucket}",
            StaticFiles(directory=str(media_dir)),
            name=f"local-{bucket}",
        )
