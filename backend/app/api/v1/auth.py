import json
from typing import Any, Dict

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.dependencies import CurrentUser, DbSession, resolve_auth_claims
from app.schemas import AuthMeResponse, AuthSyncRequest, StatusResponse
from app.services.auth_service import handle_clerk_webhook, to_auth_me
from app.services.user_service import get_or_create_user_from_clerk

router = APIRouter()
bearer = HTTPBearer(auto_error=False)


@router.get("/me", response_model=AuthMeResponse)
async def get_me(user: CurrentUser) -> AuthMeResponse:
    """Return the authenticated user's profile and credit balance."""
    return to_auth_me(user)


@router.post("/sync", response_model=AuthMeResponse)
async def sync_user(
    request: Request,
    db: DbSession,
    body: AuthSyncRequest | None = None,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
) -> AuthMeResponse:
    """Sync Clerk user into local database (first login)."""
    payload = body or AuthSyncRequest()
    profile = await resolve_auth_claims(
        request,
        credentials,
        body_email=payload.email,
        body_display_name=payload.display_name,
        body_avatar_url=payload.avatar_url,
    )

    user = await get_or_create_user_from_clerk(
        db,
        clerk_id=profile["clerk_id"],
        email=profile["email"],
        display_name=profile["display_name"],
        avatar_url=profile["avatar_url"],
    )
    return to_auth_me(user)


@router.post("/webhook", response_model=StatusResponse)
async def clerk_webhook(request: Request, db: DbSession) -> StatusResponse:
    """Clerk webhook endpoint for user lifecycle events."""
    body = await request.body()
    try:
        event: Dict[str, Any] = json.loads(body)
        await handle_clerk_webhook(db, event)
        return StatusResponse(message="Webhook processed")
    except json.JSONDecodeError as exc:
        raise HTTPException(status_code=400, detail="Invalid JSON") from exc
