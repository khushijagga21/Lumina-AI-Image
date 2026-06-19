from typing import Annotated, Any, Dict, Optional

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.security import try_verify_clerk_token
from app.db.session import get_db
from app.models import User
from app.services.clerk_service import fetch_clerk_user, resolve_clerk_profile
from app.services.user_service import get_or_create_user_from_clerk

settings = get_settings()
bearer_scheme = HTTPBearer(auto_error=False)


def _dev_headers(request: Request) -> Optional[Dict[str, Any]]:
    """Trust Clerk profile headers in local development when JWT verification fails."""
    if settings.is_production or not settings.dev_trust_clerk_headers:
        return None

    clerk_id = request.headers.get("X-Clerk-User-Id", "").strip()
    email = request.headers.get("X-Clerk-Email", "").strip()
    if not clerk_id or not email:
        return None

    return {
        "sub": clerk_id,
        "email": email,
        "name": request.headers.get("X-Clerk-Name") or None,
        "picture": request.headers.get("X-Clerk-Avatar") or None,
    }


async def resolve_auth_claims(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials],
    body_email: Optional[str] = None,
    body_display_name: Optional[str] = None,
    body_avatar_url: Optional[str] = None,
) -> Dict[str, Any]:
    claims: Optional[Dict[str, Any]] = None

    if credentials and credentials.credentials:
        claims = try_verify_clerk_token(credentials.credentials)

    if not claims:
        claims = _dev_headers(request)

    if not claims:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated — sign out and sign in again",
        )

    clerk_id = claims.get("sub", "")
    if not clerk_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

    clerk_user = await fetch_clerk_user(clerk_id)
    email, display_name, avatar_url = resolve_clerk_profile(
        clerk_id,
        claims,
        clerk_user=clerk_user or None,
        body_email=body_email or claims.get("email"),
        body_display_name=body_display_name or claims.get("name"),
        body_avatar_url=body_avatar_url or claims.get("picture"),
    )

    return {
        "clerk_id": clerk_id,
        "email": email,
        "display_name": display_name,
        "avatar_url": avatar_url,
    }


async def get_current_user_optional(
    request: Request,
    credentials: Annotated[Optional[HTTPAuthorizationCredentials], Depends(bearer_scheme)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> Optional[User]:
    claims: Optional[Dict[str, Any]] = None

    if credentials and credentials.credentials:
        claims = try_verify_clerk_token(credentials.credentials)

    if not claims:
        claims = _dev_headers(request)

    if not claims:
        return None

    clerk_id = claims.get("sub")
    if not clerk_id:
        return None

    result = await db.execute(
        select(User)
        .where(User.clerk_id == clerk_id)
        .options(selectinload(User.subscriptions))
    )
    user = result.scalar_one_or_none()
    if user:
        return user

    clerk_user = await fetch_clerk_user(clerk_id)
    email, display_name, avatar_url = resolve_clerk_profile(
        clerk_id,
        claims,
        clerk_user=clerk_user or None,
        body_email=claims.get("email"),
        body_display_name=claims.get("name"),
        body_avatar_url=claims.get("picture"),
    )

    return await get_or_create_user_from_clerk(
        db,
        clerk_id=clerk_id,
        email=email,
        display_name=display_name,
        avatar_url=avatar_url,
    )


async def get_current_user(
    user: Annotated[Optional[User], Depends(get_current_user_optional)],
) -> User:
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated — sign out and sign in again",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account disabled")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]
DbSession = Annotated[AsyncSession, Depends(get_db)]
