import asyncio
import io
import uuid
from datetime import datetime, timezone
from typing import AsyncGenerator, List, Optional

from PIL import Image
from sqlalchemy import select, func, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import (
    Generation,
    GenerationStatus,
    GenerationUpload,
    User,
    Upload,
    Message,
    MessageRole,
    Credit,
    CreditType,
)
from app.schemas import (
    GenerationCreate,
    GenerationResponse,
    GenerationListResponse,
    GenerationProgressResponse,
)
from app.services.inference_service import generate_image
from app.services.storage_service import upload_generation_result, download_upload_bytes, get_signed_url
from app.core.config import get_settings

settings = get_settings()

STAGE_LABELS = {
    GenerationStatus.PENDING: "Queued",
    GenerationStatus.UPLOADING: "Uploading image",
    GenerationStatus.DETECTING_FACE: "Detecting face",
    GenerationStatus.EXTRACTING_IDENTITY: "Extracting identity",
    GenerationStatus.GENERATING: "Generating photo",
    GenerationStatus.UPSCALING: "Upscaling image",
    GenerationStatus.COMPLETED: "Complete",
    GenerationStatus.FAILED: "Failed",
    GenerationStatus.CANCELLED: "Cancelled",
}

WORKFLOW_STAGES = [
    (GenerationStatus.UPLOADING, 10),
    (GenerationStatus.DETECTING_FACE, 20),
    (GenerationStatus.EXTRACTING_IDENTITY, 35),
    (GenerationStatus.GENERATING, 75),
    (GenerationStatus.UPSCALING, 95),
    (GenerationStatus.COMPLETED, 100),
]


async def _deduct_credit_for_generation(
    db: AsyncSession, user: User, generation_id: uuid.UUID
) -> bool:
    if user.credits_balance <= 0:
        return False
    user.credits_balance -= 1
    db.add(
        Credit(
            user_id=user.id,
            amount=-1,
            balance_after=user.credits_balance,
            type=CreditType.USAGE,
            reason="generation",
            generation_id=generation_id,
        )
    )
    await db.flush()
    return True


async def _refund_credit(db: AsyncSession, user: User, generation_id: uuid.UUID) -> None:
    user.credits_balance += 1
    db.add(
        Credit(
            user_id=user.id,
            amount=1,
            balance_after=user.credits_balance,
            type=CreditType.REFUND,
            reason="generation failed",
            generation_id=generation_id,
        )
    )


async def create_generation(
    db: AsyncSession,
    user: User,
    data: GenerationCreate,
    upload_ids: Optional[List[uuid.UUID]] = None,
) -> GenerationResponse:
    ids = upload_ids if upload_ids is not None else data.reference_upload_ids

    if user.credits_balance <= 0:
        raise ValueError("Insufficient credits")

    gen = Generation(
        user_id=user.id,
        prompt=data.prompt,
        settings=data.settings.model_dump(),
        status=GenerationStatus.PENDING,
        progress=0,
        conversation_id=data.conversation_id,
        parent_generation_id=data.parent_generation_id,
    )
    db.add(gen)
    await db.flush()

    if not await _deduct_credit_for_generation(db, user, gen.id):
        raise ValueError("Insufficient credits")

    for i, uid in enumerate(ids):
        db.add(GenerationUpload(generation_id=gen.id, upload_id=uid, sort_order=i))

    await db.flush()
    return GenerationResponse.model_validate(gen)


async def _set_stage(db: AsyncSession, gen: Generation, status: GenerationStatus, progress: int) -> None:
    gen.status = status
    gen.progress = progress
    await db.commit()


async def run_generation_pipeline(db: AsyncSession, generation_id: uuid.UUID) -> None:
    result = await db.execute(select(Generation).where(Generation.id == generation_id))
    gen = result.scalar_one_or_none()
    if not gen or gen.status == GenerationStatus.CANCELLED:
        return

    user_result = await db.execute(select(User).where(User.id == gen.user_id))
    user = user_result.scalar_one()

    try:
        for status, progress in WORKFLOW_STAGES[:-1]:
            result = await db.execute(select(Generation).where(Generation.id == generation_id))
            gen = result.scalar_one()
            if gen.status == GenerationStatus.CANCELLED:
                return
            await _set_stage(db, gen, status, progress)
            await asyncio.sleep(0.8)

        uploads_result = await db.execute(
            select(Upload)
            .join(GenerationUpload, GenerationUpload.upload_id == Upload.id)
            .where(GenerationUpload.generation_id == generation_id)
            .order_by(GenerationUpload.sort_order)
        )
        uploads = list(uploads_result.scalars().all())

        reference_bytes: List[bytes] = []
        for upload in uploads:
            try:
                reference_bytes.append(download_upload_bytes(upload.storage_path))
            except Exception:
                if upload.public_url:
                    import httpx
                    async with httpx.AsyncClient() as client:
                        resp = await client.get(upload.public_url)
                        if resp.status_code == 200:
                            reference_bytes.append(resp.content)

        image_bytes, provider = await generate_image(
            gen.prompt, gen.settings, reference_bytes, generation_id=generation_id
        )

        storage_path, signed_url = upload_generation_result(
            gen.user_id, gen.id, image_bytes, "image/png"
        )

        img = Image.open(io.BytesIO(image_bytes))
        width, height = img.size

        result = await db.execute(select(Generation).where(Generation.id == generation_id))
        gen = result.scalar_one()
        if gen.status == GenerationStatus.CANCELLED:
            return

        gen.status = GenerationStatus.COMPLETED
        gen.progress = 100
        gen.result_url = signed_url
        gen.result_storage_path = storage_path
        gen.result_width = width
        gen.result_height = height
        gen.completed_at = datetime.now(timezone.utc)
        gen.settings = {**gen.settings, "provider": provider}

        msg_result = await db.execute(
            select(Message).where(Message.generation_id == generation_id)
        )
        assistant_msg = msg_result.scalar_one_or_none()
        if assistant_msg:
            assistant_msg.content = "Here's your generated image."

        await db.commit()
    except Exception as exc:
        await db.rollback()
        result = await db.execute(select(Generation).where(Generation.id == generation_id))
        gen = result.scalar_one_or_none()
        if gen and gen.status != GenerationStatus.CANCELLED:
            gen.status = GenerationStatus.FAILED
            gen.error_message = str(exc)[:500]
            user_result = await db.execute(select(User).where(User.id == gen.user_id))
            user = user_result.scalar_one_or_none()
            if user:
                await _refund_credit(db, user, generation_id)
            msg_result = await db.execute(
                select(Message).where(Message.generation_id == generation_id)
            )
            assistant_msg = msg_result.scalar_one_or_none()
            if assistant_msg:
                assistant_msg.content = f"Generation failed: {str(exc)[:200]}"
            await db.commit()


async def get_generation(db: AsyncSession, user: User, generation_id: uuid.UUID) -> Optional[GenerationResponse]:
    result = await db.execute(
        select(Generation).where(Generation.id == generation_id, Generation.user_id == user.id)
    )
    gen = result.scalar_one_or_none()
    return GenerationResponse.model_validate(gen) if gen else None


async def get_generation_progress(
    db: AsyncSession, user: User, generation_id: uuid.UUID
) -> Optional[GenerationProgressResponse]:
    result = await db.execute(
        select(Generation).where(Generation.id == generation_id, Generation.user_id == user.id)
    )
    gen = result.scalar_one_or_none()
    if not gen:
        return None
    return GenerationProgressResponse(
        id=gen.id,
        status=gen.status,
        progress=gen.progress,
        stage_label=STAGE_LABELS.get(gen.status, "Processing"),
        result_url=gen.result_url,
        error_message=gen.error_message,
    )


async def list_generations(
    db: AsyncSession, user: User, limit: int = 20, offset: int = 0
) -> GenerationListResponse:
    count_result = await db.execute(
        select(func.count()).select_from(Generation).where(Generation.user_id == user.id)
    )
    total = count_result.scalar() or 0

    result = await db.execute(
        select(Generation)
        .where(Generation.user_id == user.id)
        .order_by(Generation.created_at.desc())
        .limit(limit)
        .offset(offset)
    )
    items = [GenerationResponse.model_validate(g) for g in result.scalars().all()]
    return GenerationListResponse(items=items, total=total)


async def cancel_generation(db: AsyncSession, user: User, generation_id: uuid.UUID) -> bool:
    result = await db.execute(
        select(Generation).where(Generation.id == generation_id, Generation.user_id == user.id)
    )
    gen = result.scalar_one_or_none()
    if not gen or gen.status in (GenerationStatus.COMPLETED, GenerationStatus.FAILED):
        return False
    gen.status = GenerationStatus.CANCELLED
    await _refund_credit(db, user, generation_id)
    await db.flush()
    return True
