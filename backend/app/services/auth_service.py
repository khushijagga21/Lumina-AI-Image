from typing import Any, Dict

from sqlalchemy.ext.asyncio import AsyncSession

from app.models import PlanTier, SubscriptionStatus, User
from app.schemas import AuthMeResponse, ClerkWebhookEvent
from app.services.user_service import get_or_create_user_from_clerk


async def handle_clerk_webhook(db: AsyncSession, event: Dict[str, Any]) -> None:
    event_type = event.get("type", "")
    data = event.get("data", {})

    if event_type in ("user.created", "user.updated"):
        clerk_id = data.get("id")
        emails = data.get("email_addresses", [])
        email = emails[0]["email_address"] if emails else data.get("email_address", "")
        first = data.get("first_name", "") or ""
        last = data.get("last_name", "") or ""
        display_name = f"{first} {last}".strip() or None
        avatar = data.get("image_url")

        if clerk_id and email:
            await get_or_create_user_from_clerk(db, clerk_id, email, display_name, avatar)

    elif event_type == "user.deleted":
        from sqlalchemy import select

        clerk_id = data.get("id")
        if clerk_id:
            result = await db.execute(select(User).where(User.clerk_id == clerk_id))
            user = result.scalar_one_or_none()
            if user:
                user.is_active = False


def _plan_for_user(user: User) -> PlanTier:
    subs = user.__dict__.get("subscriptions")
    if not subs:
        return PlanTier.FREE
    active = next(
        (
            s
            for s in subs
            if s.status
            in (SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIALING, SubscriptionStatus.PAST_DUE)
        ),
        None,
    )
    return active.plan if active else PlanTier.FREE


def to_auth_me(user: User) -> AuthMeResponse:
    return AuthMeResponse(
        id=user.id,
        clerk_id=user.clerk_id,
        email=user.email,
        display_name=user.display_name,
        avatar_url=user.avatar_url,
        plan=_plan_for_user(user),
        credits=user.credits_balance,
    )
