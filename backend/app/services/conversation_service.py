import uuid
from typing import List, Optional

from sqlalchemy import select, func, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models import Conversation, Message, MessageRole, User, Generation
from app.schemas import (
    ConversationCreate,
    ConversationResponse,
    ConversationListResponse,
    ConversationUpdate,
    MessageCreate,
    MessageResponse,
    MessageListResponse,
    GenerationCreate,
    GenerationResponse,
)
from app.services import generation_service, upload_service


async def create_conversation(
    db: AsyncSession, user: User, data: ConversationCreate
) -> ConversationResponse:
    conv = Conversation(user_id=user.id, title=data.title or "New chat")
    db.add(conv)
    await db.flush()
    return ConversationResponse.model_validate(conv)


async def list_conversations(
    db: AsyncSession, user: User, limit: int = 50, offset: int = 0
) -> ConversationListResponse:
    count = await db.execute(
        select(func.count()).select_from(Conversation).where(
            Conversation.user_id == user.id, Conversation.is_archived == False  # noqa: E712
        )
    )
    total = count.scalar() or 0

    result = await db.execute(
        select(Conversation)
        .where(Conversation.user_id == user.id, Conversation.is_archived == False)  # noqa: E712
        .order_by(Conversation.updated_at.desc())
        .limit(limit)
        .offset(offset)
    )
    items = [ConversationResponse.model_validate(c) for c in result.scalars().all()]
    return ConversationListResponse(items=items, total=total)


async def get_conversation(
    db: AsyncSession, user: User, conversation_id: uuid.UUID
) -> Optional[ConversationResponse]:
    result = await db.execute(
        select(Conversation).where(
            Conversation.id == conversation_id, Conversation.user_id == user.id
        )
    )
    conv = result.scalar_one_or_none()
    return ConversationResponse.model_validate(conv) if conv else None


async def update_conversation(
    db: AsyncSession, user: User, conversation_id: uuid.UUID, data: ConversationUpdate
) -> Optional[ConversationResponse]:
    result = await db.execute(
        select(Conversation).where(
            Conversation.id == conversation_id, Conversation.user_id == user.id
        )
    )
    conv = result.scalar_one_or_none()
    if not conv:
        return None
    if data.title is not None:
        conv.title = data.title
    if data.is_archived is not None:
        conv.is_archived = data.is_archived
    await db.flush()
    return ConversationResponse.model_validate(conv)


async def delete_conversation(
    db: AsyncSession, user: User, conversation_id: uuid.UUID
) -> bool:
    result = await db.execute(
        select(Conversation).where(
            Conversation.id == conversation_id, Conversation.user_id == user.id
        )
    )
    conv = result.scalar_one_or_none()
    if not conv:
        return False
    await db.delete(conv)
    await db.flush()
    return True


async def list_messages(
    db: AsyncSession, user: User, conversation_id: uuid.UUID, limit: int = 100
) -> Optional[MessageListResponse]:
    conv = await get_conversation(db, user, conversation_id)
    if not conv:
        return None

    result = await db.execute(
        select(Message)
        .where(Message.conversation_id == conversation_id)
        .order_by(Message.created_at.asc())
        .limit(limit)
        .options(selectinload(Message.generation))
    )
    messages = result.scalars().all()
    items: List[MessageResponse] = []
    for m in messages:
        item = MessageResponse(
            id=m.id,
            role=m.role.value,
            content=m.content,
            generation_id=m.generation_id,
            upload_ids=list(m.upload_ids or []),
            created_at=m.created_at,
        )
        if m.generation:
            item.result_url = m.generation.result_url
            item.generation_status = m.generation.status.value
            item.generation_progress = m.generation.progress
        items.append(item)
    return MessageListResponse(items=items, total=len(items))


async def _auto_title(db: AsyncSession, conv: Conversation, prompt: str) -> None:
    if conv.title == "New chat" and prompt:
        conv.title = prompt[:60] + ("..." if len(prompt) > 60 else "")


async def send_message_and_generate(
    db: AsyncSession,
    user: User,
    conversation_id: uuid.UUID,
    data: MessageCreate,
) -> tuple[MessageResponse, GenerationResponse]:
    result = await db.execute(
        select(Conversation).where(
            Conversation.id == conversation_id, Conversation.user_id == user.id
        )
    )
    conv = result.scalar_one_or_none()
    if not conv:
        raise ValueError("Conversation not found")

    upload_ids = data.reference_upload_ids or []
    if upload_ids:
        uploads = await upload_service.get_user_uploads_by_ids(db, user, upload_ids)
        if len(uploads) != len(upload_ids):
            raise ValueError("One or more reference uploads not found")

    user_msg = Message(
        conversation_id=conversation_id,
        role=MessageRole.USER,
        content=data.content,
        upload_ids=[uid for uid in upload_ids],
    )
    db.add(user_msg)
    await _auto_title(db, conv, data.content)
    await db.flush()

    gen_data = GenerationCreate(
        prompt=data.content,
        reference_upload_ids=upload_ids,
        settings=data.settings,
        conversation_id=conversation_id,
        parent_generation_id=data.parent_generation_id,
    )
    gen_resp = await generation_service.create_generation(db, user, gen_data, upload_ids)

    assistant_msg = Message(
        conversation_id=conversation_id,
        role=MessageRole.ASSISTANT,
        content="Generating your image...",
        generation_id=gen_resp.id,
    )
    db.add(assistant_msg)
    conv.updated_at = user_msg.created_at
    await db.flush()

    msg_resp = MessageResponse(
        id=assistant_msg.id,
        role=assistant_msg.role.value,
        content=assistant_msg.content,
        generation_id=gen_resp.id,
        upload_ids=[],
        generation_status=gen_resp.status.value,
        generation_progress=gen_resp.progress,
        created_at=assistant_msg.created_at,
    )
    return msg_resp, gen_resp
