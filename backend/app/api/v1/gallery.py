import uuid
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from app.core.dependencies import CurrentUser, DbSession
from app.schemas import GalleryItem, GalleryListResponse, GalleryDownloadResponse, StatusResponse
from app.services import gallery_service

router = APIRouter()


@router.get("", response_model=GalleryListResponse)
async def list_gallery(
    user: CurrentUser,
    db: DbSession,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    search: Optional[str] = Query(None),
    date_from: Optional[datetime] = Query(None),
    date_to: Optional[datetime] = Query(None),
) -> GalleryListResponse:
    """Paginated gallery with search and date filters."""
    return await gallery_service.list_gallery(
        db, user, page, page_size, search, date_from, date_to
    )


@router.get("/{generation_id}", response_model=GalleryItem)
async def get_gallery_item(
    generation_id: uuid.UUID,
    user: CurrentUser,
    db: DbSession,
) -> GalleryItem:
    """Get a single gallery item."""
    item = await gallery_service.get_gallery_item(db, user, generation_id)
    if not item:
        raise HTTPException(status_code=404, detail="Gallery item not found")
    return item


@router.get("/{generation_id}/download", response_model=GalleryDownloadResponse)
async def download_image(
    generation_id: uuid.UUID,
    user: CurrentUser,
    db: DbSession,
) -> GalleryDownloadResponse:
    """Get a signed download URL for a gallery image."""
    result = await gallery_service.get_download_url(db, user, generation_id)
    if not result:
        raise HTTPException(status_code=404, detail="Image not available")
    return result


@router.delete("/{generation_id}", response_model=StatusResponse)
async def delete_gallery_item(
    generation_id: uuid.UUID,
    user: CurrentUser,
    db: DbSession,
) -> StatusResponse:
    """Delete an image from the gallery."""
    deleted = await gallery_service.delete_gallery_item(db, user, generation_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Gallery item not found")
    return StatusResponse(message="Gallery item deleted")
