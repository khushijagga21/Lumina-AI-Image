import io
import uuid
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.models import User, PlanTier, Credit, CreditType, Subscription, SubscriptionStatus
from app.schemas import UserProfile, UserUpdate, CreditsResponse

settings = get_settings()

PLAN_CREDITS = {
    PlanTier.FREE: 5,
    PlanTier.PRO: 100,
    PlanTier.ENTERPRISE: 999999,
}


async def get_or_create_user_from_clerk(
    db: AsyncSession,
    clerk_id: str,
    email: str,
    display_name: Optional[str] = None,
    avatar_url: Optional[str] = None,
) -> User:
    result = await db.execute(select(User).where(User.clerk_id == clerk_id))
    user = result.scalar_one_or_none()
    if user:
        user.email = email
        if display_name:
            user.display_name = display_name
        if avatar_url:
            user.avatar_url = avatar_url
        return user

    user = User(
        clerk_id=clerk_id,
        email=email,
        display_name=display_name,
        avatar_url=avatar_url,
        credits_balance=settings.free_monthly_credits,
    )
    db.add(user)
    await db.flush()
    return user


async def get_user_profile(db: AsyncSession, user: User) -> UserProfile:
    return UserProfile.model_validate(user)


async def update_user_profile(db: AsyncSession, user: User, data: UserUpdate) -> UserProfile:
    if data.display_name is not None:
        user.display_name = data.display_name
    await db.flush()
    return UserProfile.model_validate(user)


async def get_user_credits(user: User) -> CreditsResponse:
    active_sub = None
    monthly = settings.free_monthly_credits
    plan = PlanTier.FREE
    if user.subscriptions:
        active_sub = next((s for s in user.subscriptions if s.status.value in ("active", "trialing")), None)
    if active_sub:
        monthly = active_sub.monthly_credits
        plan = active_sub.plan

    return CreditsResponse(
        credits=user.credits_balance,
        monthly_credits=monthly,
        plan=plan,
    )


async def deduct_credit(db: AsyncSession, user: User, reason: str, generation_id: Optional[uuid.UUID] = None) -> bool:
    if user.credits_balance <= 0:
        return False
    user.credits_balance -= 1
    tx = Credit(
        user_id=user.id,
        amount=-1,
        balance_after=user.credits_balance,
        type=CreditType.USAGE,
        reason=reason,
        generation_id=generation_id,
    )
    db.add(tx)
    await db.flush()
    return True
