from fastapi import APIRouter

from app.api.v1 import auth, uploads, generation, users, gallery, billing, conversations, config

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(users.router, prefix="/users", tags=["users"])
api_router.include_router(uploads.router, prefix="/uploads", tags=["uploads"])
api_router.include_router(generation.router, prefix="/generation", tags=["generation"])
api_router.include_router(conversations.router, prefix="/conversations", tags=["conversations"])
api_router.include_router(gallery.router, prefix="/gallery", tags=["gallery"])
api_router.include_router(billing.router, prefix="/billing", tags=["billing"])
api_router.include_router(config.router, prefix="/config", tags=["config"])
