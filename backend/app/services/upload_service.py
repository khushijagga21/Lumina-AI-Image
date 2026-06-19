import io
import uuid
from pathlib import Path
from typing import TYPE_CHECKING

from PIL import Image

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.models import Upload, User
from app.schemas import UploadResponse, UploadListResponse
from app.services.storage_service import get_signed_url, save_local_file, try_supabase_upload

if TYPE_CHECKING:
    from supabase import Client

settings = get_settings()

ALLOWED_MIME = {"image/jpeg", "image/png", "image/webp"}


async def validate_image_content(content: bytes, mime_type: str) -> tuple[int, int]:
    img = Image.open(io.BytesIO(content))
    return img.size


async def upload_file(
    db: AsyncSession,
    user: User,
    filename: str,
    content: bytes,
    mime_type: str,
) -> UploadResponse:
    if mime_type not in ALLOWED_MIME:
        raise ValueError(f"Unsupported file type: {mime_type}")
    if len(content) > settings.max_upload_size_bytes:
        raise ValueError(f"File exceeds {settings.max_upload_size_mb}MB limit")

    count_result = await db.execute(
        select(func.count()).select_from(Upload).where(Upload.user_id == user.id)
    )
    if (count_result.scalar() or 0) >= settings.max_reference_photos:
        raise ValueError(f"Maximum {settings.max_reference_photos} reference photos allowed")

    width, height = await validate_image_content(content, mime_type)
    ext = filename.rsplit(".", 1)[-1].lower()
    storage_path = f"{user.id}/{uuid.uuid4()}.{ext}"

    bucket = settings.supabase_storage_bucket
    public_url = try_supabase_upload(bucket, storage_path, content, mime_type)
    if not public_url:
        public_url = save_local_file("uploads", storage_path, content)
    else:
        signed = get_signed_url(bucket, storage_path, 60 * 60 * 24)
        if signed:
            public_url = signed

    record = Upload(
        user_id=user.id,
        filename=filename,
        storage_path=storage_path,
        public_url=public_url,
        mime_type=mime_type,
        size_bytes=len(content),
        width=width,
        height=height,
    )
    db.add(record)
    await db.flush()
    return UploadResponse.model_validate(record)


async def list_uploads(db: AsyncSession, user: User) -> UploadListResponse:
    result = await db.execute(
        select(Upload).where(Upload.user_id == user.id).order_by(Upload.created_at.desc())
    )
    items = [UploadResponse.model_validate(u) for u in result.scalars().all()]
    return UploadListResponse(items=items, total=len(items))


async def delete_upload(db: AsyncSession, user: User, upload_id: uuid.UUID) -> bool:
    result = await db.execute(
        select(Upload).where(Upload.id == upload_id, Upload.user_id == user.id)
    )
    upload = result.scalar_one_or_none()
    if not upload:
        return False

    try:
        from app.services.storage_service import try_supabase_delete

        deleted_remote = try_supabase_delete(settings.supabase_storage_bucket, upload.storage_path)
        if not deleted_remote:
            local_path = Path(__file__).resolve().parents[2] / "local_storage" / "uploads" / upload.storage_path
            if local_path.exists():
                local_path.unlink()
    except Exception:
        pass  # log in production

    await db.delete(upload)
    await db.flush()
    return True


async def get_user_uploads_by_ids(
    db: AsyncSession, user: User, upload_ids: list[uuid.UUID]
) -> list[Upload]:
    result = await db.execute(
        select(Upload).where(Upload.user_id == user.id, Upload.id.in_(upload_ids))
    )
    return list(result.scalars().all())
