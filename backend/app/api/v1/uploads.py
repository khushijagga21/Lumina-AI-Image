import uuid

from fastapi import APIRouter, File, HTTPException, UploadFile

from app.core.dependencies import CurrentUser, DbSession
from app.schemas import UploadResponse, UploadListResponse, StatusResponse
from app.services import upload_service

router = APIRouter()


@router.post("", response_model=UploadResponse, status_code=201)
async def upload_image(
    user: CurrentUser,
    db: DbSession,
    file: UploadFile = File(...),
) -> UploadResponse:
    """Upload a reference photo (JPG, PNG, WEBP)."""
    content = await file.read()
    mime = file.content_type or "application/octet-stream"
    try:
        return await upload_service.upload_file(
            db, user, file.filename or "upload.jpg", content, mime
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.post("/batch", response_model=UploadListResponse, status_code=201)
async def upload_batch(
    user: CurrentUser,
    db: DbSession,
    files: list[UploadFile] = File(...),
) -> UploadListResponse:
    """Upload multiple reference photos at once."""
    uploaded = []
    errors = []
    for file in files:
        content = await file.read()
        mime = file.content_type or "application/octet-stream"
        try:
            item = await upload_service.upload_file(
                db, user, file.filename or "upload.jpg", content, mime
            )
            uploaded.append(item)
        except ValueError as exc:
            errors.append(str(exc))

    if errors and not uploaded:
        raise HTTPException(status_code=400, detail="; ".join(errors))

    return UploadListResponse(items=uploaded, total=len(uploaded))


@router.get("", response_model=UploadListResponse)
async def list_uploads(user: CurrentUser, db: DbSession) -> UploadListResponse:
    """List all reference uploads for the current user."""
    return await upload_service.list_uploads(db, user)


@router.delete("/{upload_id}", response_model=StatusResponse)
async def delete_upload(
    upload_id: uuid.UUID,
    user: CurrentUser,
    db: DbSession,
) -> StatusResponse:
    """Delete a reference upload."""
    deleted = await upload_service.delete_upload(db, user, upload_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Upload not found")
    return StatusResponse(message="Upload deleted")
