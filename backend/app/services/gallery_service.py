import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlalchemy import select, func, and_
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Generation, GenerationStatus, User
from app.schemas import GalleryItem, GalleryListResponse, GalleryDownloadResponse

from app.services.storage_service import get_signed_url, delete_generation_file


async def list_gallery(
    db: AsyncSession,
    user: User,
    page: int = 1,
    page_size: int = 20,
    search: Optional[str] = None,
    date_from: Optional[datetime] = None,
    date_to: Optional[datetime] = None,
) -> GalleryListResponse:
    query = select(Generation).where(
        Generation.user_id == user.id,
        Generation.status == GenerationStatus.COMPLETED,
    )

    if search:
        query = query.where(Generation.prompt.ilike(f"%{search}%"))
    if date_from:
        query = query.where(Generation.created_at >= date_from)
    if date_to:
        query = query.where(Generation.created_at <= date_to)

    count_q = select(func.count()).select_from(query.subquery())
    total = (await db.execute(count_q)).scalar() or 0

    offset = (page - 1) * page_size
    result = await db.execute(
        query.order_by(Generation.created_at.desc()).limit(page_size).offset(offset)
    )
    items = [GalleryItem.model_validate(g) for g in result.scalars().all()]

    return GalleryListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        has_more=offset + len(items) < total,
    )


async def get_gallery_item(
    db: AsyncSession, user: User, generation_id: uuid.UUID
) -> Optional[GalleryItem]:
    result = await db.execute(
        select(Generation).where(
            Generation.id == generation_id,
            Generation.user_id == user.id,
            Generation.status == GenerationStatus.COMPLETED,
        )
    )
    gen = result.scalar_one_or_none()
    return GalleryItem.model_validate(gen) if gen else None


async def delete_gallery_item(db: AsyncSession, user: User, generation_id: uuid.UUID) -> bool:
    result = await db.execute(
        select(Generation).where(Generation.id == generation_id, Generation.user_id == user.id)
    )
    gen = result.scalar_one_or_none()
    if not gen:
        return False
    if gen.result_storage_path:
        delete_generation_file(gen.result_storage_path)
    await db.delete(gen)
    await db.flush()
    return True


async def get_download_url(
    db: AsyncSession, user: User, generation_id: uuid.UUID
) -> Optional[GalleryDownloadResponse]:
    result = await db.execute(
        select(Generation).where(
            Generation.id == generation_id,
            Generation.user_id == user.id,
            Generation.status == GenerationStatus.COMPLETED,
        )
    )
    gen = result.scalar_one_or_none()
    if not gen or not gen.result_url:
        return None

    if gen.result_storage_path:
        signed = get_signed_url("generations", gen.result_storage_path, 3600)
        if signed:
            return GalleryDownloadResponse(download_url=signed, expires_in_seconds=3600)
    return GalleryDownloadResponse(download_url=gen.result_url, expires_in_seconds=3600)
