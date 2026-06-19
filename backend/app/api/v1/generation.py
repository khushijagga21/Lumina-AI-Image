import asyncio
import json
import uuid

from fastapi import APIRouter, BackgroundTasks, HTTPException
from fastapi.responses import StreamingResponse

from app.core.dependencies import CurrentUser, DbSession
from app.db.session import AsyncSessionLocal
from app.schemas import (
    GenerationCreate,
    GenerationResponse,
    GenerationListResponse,
    GenerationProgressResponse,
    StatusResponse,
)
from app.services import generation_service, upload_service

router = APIRouter()


async def _run_pipeline(generation_id: uuid.UUID) -> None:
    async with AsyncSessionLocal() as db:
        await generation_service.run_generation_pipeline(db, generation_id)


@router.post("", response_model=GenerationResponse, status_code=202)
async def create_generation(
    data: GenerationCreate,
    user: CurrentUser,
    db: DbSession,
    background_tasks: BackgroundTasks,
) -> GenerationResponse:
    """Start a new AI photo generation job."""
    uploads = await upload_service.get_user_uploads_by_ids(db, user, data.reference_upload_ids)
    if data.reference_upload_ids and len(uploads) != len(data.reference_upload_ids):
        raise HTTPException(status_code=400, detail="One or more reference uploads not found")

    try:
        gen = await generation_service.create_generation(db, user, data, data.reference_upload_ids)
    except ValueError as exc:
        raise HTTPException(status_code=402, detail=str(exc)) from exc

    background_tasks.add_task(_run_pipeline, gen.id)
    return gen


@router.get("", response_model=GenerationListResponse)
async def list_generations(
    user: CurrentUser,
    db: DbSession,
    limit: int = 20,
    offset: int = 0,
) -> GenerationListResponse:
    """List recent generation jobs."""
    return await generation_service.list_generations(db, user, limit, offset)


@router.get("/{generation_id}", response_model=GenerationResponse)
async def get_generation(
    generation_id: uuid.UUID,
    user: CurrentUser,
    db: DbSession,
) -> GenerationResponse:
    """Get generation status and result."""
    gen = await generation_service.get_generation(db, user, generation_id)
    if not gen:
        raise HTTPException(status_code=404, detail="Generation not found")
    return gen


@router.get("/{generation_id}/progress", response_model=GenerationProgressResponse)
async def get_progress(
    generation_id: uuid.UUID,
    user: CurrentUser,
    db: DbSession,
) -> GenerationProgressResponse:
    """Poll generation progress."""
    progress = await generation_service.get_generation_progress(db, user, generation_id)
    if not progress:
        raise HTTPException(status_code=404, detail="Generation not found")
    return progress


@router.get("/{generation_id}/stream")
async def stream_progress(
    generation_id: uuid.UUID,
    user: CurrentUser,
    db: DbSession,
):
    """Server-Sent Events stream for real-time generation progress."""

    async def event_generator():
        while True:
            async with AsyncSessionLocal() as db:
                progress = await generation_service.get_generation_progress(db, user, generation_id)
            if not progress:
                yield f"data: {json.dumps({'error': 'not found'})}\n\n"
                break
            payload = progress.model_dump(mode="json")
            yield f"data: {json.dumps(payload, default=str)}\n\n"
            if progress.status.value in ("completed", "failed", "cancelled"):
                break
            await asyncio.sleep(1)

    return StreamingResponse(event_generator(), media_type="text/event-stream")


@router.post("/{generation_id}/cancel", response_model=StatusResponse)
async def cancel_generation(
    generation_id: uuid.UUID,
    user: CurrentUser,
    db: DbSession,
) -> StatusResponse:
    """Cancel an in-progress generation."""
    cancelled = await generation_service.cancel_generation(db, user, generation_id)
    if not cancelled:
        raise HTTPException(status_code=400, detail="Cannot cancel this generation")
    return StatusResponse(message="Generation cancelled")
