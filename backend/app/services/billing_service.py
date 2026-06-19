import uuid
from datetime import datetime, timezone

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.models import User, PlanTier, Credit, CreditType, Invoice
from app.schemas import (
    PlanResponse,
    UsageResponse,
    InvoiceResponse,
    InvoiceListResponse,
    CheckoutResponse,
)
from app.services.user_service import PLAN_CREDITS

settings = get_settings()

PLAN_DETAILS = {
    PlanTier.FREE: PlanResponse(
        tier=PlanTier.FREE,
        name="Free",
        monthly_credits=5,
        price_cents=0,
        features=["5 credits/month", "720p export", "1 reference photo"],
    ),
    PlanTier.PRO: PlanResponse(
        tier=PlanTier.PRO,
        name="Pro",
        monthly_credits=100,
        price_cents=1900,
        features=["100 credits/month", "4K export", "10 reference photos", "Priority queue"],
    ),
    PlanTier.ENTERPRISE: PlanResponse(
        tier=PlanTier.ENTERPRISE,
        name="Enterprise",
        monthly_credits=999999,
        price_cents=9900,
        features=["Unlimited credits", "8K export", "API access", "Dedicated support"],
    ),
}

STRIPE_PRICE_IDS = {
    PlanTier.PRO: settings.stripe_price_id_pro or "price_pro_monthly",
    PlanTier.ENTERPRISE: settings.stripe_price_id_enterprise or "price_enterprise_monthly",
}


async def get_current_plan(user: User) -> PlanResponse:
    plan = PlanTier.FREE
    if user.subscriptions:
        active = next((s for s in user.subscriptions if s.status.value in ("active", "trialing")), None)
        if active:
            plan = active.plan
    return PLAN_DETAILS[plan]


async def get_usage(db: AsyncSession, user: User) -> UsageResponse:
    now = datetime.now(timezone.utc)
    period_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    if now.month == 12:
        period_end = period_start.replace(year=now.year + 1, month=1)
    else:
        period_end = period_start.replace(month=now.month + 1)

    result = await db.execute(
        select(func.coalesce(func.sum(Credit.amount), 0)).where(
            Credit.user_id == user.id,
            Credit.amount < 0,
            Credit.created_at >= period_start,
        )
    )
    used = abs(result.scalar() or 0)

    return UsageResponse(
        credits_used=used,
        credits_remaining=user.credits_balance,
        monthly_limit=user.subscriptions[0].monthly_credits if user.subscriptions else settings.free_monthly_credits,
        period_start=period_start,
        period_end=period_end,
    )


async def list_invoices(db: AsyncSession, user: User) -> InvoiceListResponse:
    result = await db.execute(
        select(Invoice)
        .where(Invoice.user_id == user.id)
        .order_by(Invoice.invoice_date.desc())
    )
    items = [InvoiceResponse.model_validate(i) for i in result.scalars().all()]
    return InvoiceListResponse(items=items, total=len(items))


async def create_checkout_session(db: AsyncSession, user: User, plan: PlanTier) -> CheckoutResponse:
    if plan == PlanTier.FREE:
        raise ValueError("Cannot checkout for free plan")

    if not settings.stripe_secret_key:
        return CheckoutResponse(checkout_url=f"https://checkout.stripe.com/dev/{plan.value}")

    import stripe
    stripe.api_key = settings.stripe_secret_key

    customer_id = None
    if user.subscriptions:
        for sub in user.subscriptions:
            if sub.stripe_customer_id:
                customer_id = sub.stripe_customer_id
                break

    session_params: dict = {
        "mode": "subscription",
        "line_items": [{"price": STRIPE_PRICE_IDS[plan], "quantity": 1}],
        "success_url": f"{settings.frontend_url}/dashboard/billing?success=true",
        "cancel_url": f"{settings.frontend_url}/dashboard/billing?cancelled=true",
        "metadata": {"user_id": str(user.id), "plan": plan.value},
        "subscription_data": {"metadata": {"user_id": str(user.id), "plan": plan.value}},
    }
    if customer_id:
        session_params["customer"] = customer_id
    else:
        session_params["customer_email"] = user.email

    session = stripe.checkout.Session.create(**session_params)
    return CheckoutResponse(checkout_url=session.url)
