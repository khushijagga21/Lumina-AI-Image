import uuid

from fastapi import APIRouter, BackgroundTasks, HTTPException

from app.core.dependencies import CurrentUser, DbSession
from app.db.session import AsyncSessionLocal
from app.schemas import (
    ConversationCreate,
    ConversationResponse,
    ConversationListResponse,
    ConversationUpdate,
    MessageCreate,
    MessageListResponse,
    ChatSendResponse,
    MessageResponse,
)
from app.services import conversation_service, generation_service

router = APIRouter()


async def _run_pipeline(generation_id: uuid.UUID) -> None:
    async with AsyncSessionLocal() as db:
        await generation_service.run_generation_pipeline(db, generation_id)


@router.post("", response_model=ConversationResponse, status_code=201)
async def create_conversation(
    data: ConversationCreate,
    user: CurrentUser,
    db: DbSession,
) -> ConversationResponse:
    return await conversation_service.create_conversation(db, user, data)


@router.get("", response_model=ConversationListResponse)
async def list_conversations(
    user: CurrentUser,
    db: DbSession,
    limit: int = 50,
    offset: int = 0,
) -> ConversationListResponse:
    return await conversation_service.list_conversations(db, user, limit, offset)


@router.get("/{conversation_id}", response_model=ConversationResponse)
async def get_conversation(
    conversation_id: uuid.UUID,
    user: CurrentUser,
    db: DbSession,
) -> ConversationResponse:
    conv = await conversation_service.get_conversation(db, user, conversation_id)
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conv


@router.patch("/{conversation_id}", response_model=ConversationResponse)
async def update_conversation(
    conversation_id: uuid.UUID,
    data: ConversationUpdate,
    user: CurrentUser,
    db: DbSession,
) -> ConversationResponse:
    conv = await conversation_service.update_conversation(db, user, conversation_id, data)
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conv


@router.delete("/{conversation_id}")
async def delete_conversation(
    conversation_id: uuid.UUID,
    user: CurrentUser,
    db: DbSession,
) -> dict:
    deleted = await conversation_service.delete_conversation(db, user, conversation_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return {"message": "Deleted"}


@router.get("/{conversation_id}/messages", response_model=MessageListResponse)
async def list_messages(
    conversation_id: uuid.UUID,
    user: CurrentUser,
    db: DbSession,
) -> MessageListResponse:
    messages = await conversation_service.list_messages(db, user, conversation_id)
    if messages is None:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return messages


@router.post("/{conversation_id}/messages", response_model=ChatSendResponse, status_code=202)
async def send_message(
    conversation_id: uuid.UUID,
    data: MessageCreate,
    user: CurrentUser,
    db: DbSession,
    background_tasks: BackgroundTasks,
) -> ChatSendResponse:
    try:
        msg, gen = await conversation_service.send_message_and_generate(
            db, user, conversation_id, data
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    background_tasks.add_task(_run_pipeline, gen.id)
    return ChatSendResponse(message=msg, generation=gen)
