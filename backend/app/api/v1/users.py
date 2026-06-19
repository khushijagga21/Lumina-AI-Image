import uuid

from fastapi import APIRouter, HTTPException

from app.core.dependencies import CurrentUser, DbSession
from app.schemas import UserProfile, UserUpdate, CreditsResponse
from app.services.user_service import get_user_profile, update_user_profile, get_user_credits

router = APIRouter()


@router.get("/me", response_model=UserProfile)
async def get_profile(user: CurrentUser, db: DbSession) -> UserProfile:
    """Get current user profile."""
    return await get_user_profile(db, user)


@router.patch("/me", response_model=UserProfile)
async def update_profile(
    data: UserUpdate,
    user: CurrentUser,
    db: DbSession,
) -> UserProfile:
    """Update display name and preferences."""
    return await update_user_profile(db, user, data)


@router.get("/me/credits", response_model=CreditsResponse)
async def get_credits(user: CurrentUser) -> CreditsResponse:
    """Get remaining credit balance."""
    return await get_user_credits(user)
