import uuid
from pathlib import Path
from typing import Optional

from app.core.config import get_settings

settings = get_settings()

GENERATIONS_BUCKET = "generations"
LOCAL_STORAGE_ROOT = Path(__file__).resolve().parents[2] / "local_storage"


def _get_supabase():
    if not settings.supabase_url or not settings.supabase_service_key:
        return None
    try:
        from supabase import create_client
        return create_client(settings.supabase_url, settings.supabase_service_key)
    except Exception:
        return None


def local_public_url(bucket_subdir: str, storage_path: str) -> str:
    base = settings.backend_public_url.rstrip("/")
    prefix = settings.api_v1_prefix.rstrip("/")
    return f"{base}{prefix}/media/{bucket_subdir}/{storage_path}"


def save_local_file(bucket_subdir: str, storage_path: str, content: bytes) -> str:
    dest = LOCAL_STORAGE_ROOT / bucket_subdir / storage_path
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(content)
    return local_public_url(bucket_subdir, storage_path)


def try_supabase_upload(
    bucket: str,
    storage_path: str,
    content: bytes,
    mime_type: str,
) -> Optional[str]:
    supabase = _get_supabase()
    if not supabase:
        return None
    try:
        supabase.storage.from_(bucket).upload(
            storage_path,
            content,
            file_options={"content-type": mime_type, "upsert": "false"},
        )
        return supabase.storage.from_(bucket).get_public_url(storage_path)
    except Exception:
        return None


def try_supabase_delete(bucket: str, storage_path: str) -> bool:
    supabase = _get_supabase()
    if not supabase:
        return False
    try:
        supabase.storage.from_(bucket).remove([storage_path])
        return True
    except Exception:
        return False


def upload_generation_result(
    user_id: uuid.UUID,
    generation_id: uuid.UUID,
    image_bytes: bytes,
    mime_type: str = "image/png",
) -> tuple[str, str]:
    """Upload result image to generations bucket. Returns (storage_path, public_url)."""
    ext = "png" if "png" in mime_type else "jpeg"
    storage_path = f"{user_id}/{generation_id}.{ext}"

    public_url = try_supabase_upload(GENERATIONS_BUCKET, storage_path, image_bytes, mime_type)
    if public_url:
        signed = get_signed_url(GENERATIONS_BUCKET, storage_path, 60 * 60 * 24 * 7)
        return storage_path, signed or public_url

    public_url = save_local_file("generations", storage_path, image_bytes)
    return storage_path, public_url


def get_signed_url(bucket: str, storage_path: str, expires_seconds: int = 3600) -> Optional[str]:
    supabase = _get_supabase()
    if not supabase:
        return None
    try:
        signed = supabase.storage.from_(bucket).create_signed_url(storage_path, expires_seconds)
        return signed.get("signedURL") or signed.get("signedUrl")
    except Exception:
        return None


def download_upload_bytes(storage_path: str, bucket: Optional[str] = None) -> bytes:
    bucket = bucket or settings.supabase_storage_bucket
    supabase = _get_supabase()
    if supabase:
        try:
            return supabase.storage.from_(bucket).download(storage_path)
        except Exception:
            pass

    local_path = LOCAL_STORAGE_ROOT / bucket / storage_path
    if local_path.exists():
        return local_path.read_bytes()
    raise FileNotFoundError(storage_path)


def delete_generation_file(storage_path: str) -> None:
    if not try_supabase_delete(GENERATIONS_BUCKET, storage_path):
        local_path = LOCAL_STORAGE_ROOT / "generations" / storage_path
        if local_path.exists():
            local_path.unlink()
