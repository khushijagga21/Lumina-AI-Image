import uuid
from datetime import datetime, timezone
from typing import Any, Dict, Optional

import stripe
from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.models import (
    User,
    Subscription,
    SubscriptionStatus,
    PlanTier,
    Invoice,
    InvoiceStatus,
    Credit,
    CreditType,
)
from app.services.user_service import PLAN_CREDITS

settings = get_settings()

STRIPE_STATUS_MAP = {
    "active": SubscriptionStatus.ACTIVE,
    "trialing": SubscriptionStatus.TRIALING,
    "past_due": SubscriptionStatus.PAST_DUE,
    "canceled": SubscriptionStatus.CANCELED,
    "incomplete": SubscriptionStatus.INCOMPLETE,
    "paused": SubscriptionStatus.PAUSED,
    "unpaid": SubscriptionStatus.PAST_DUE,
}

INVOICE_STATUS_MAP = {
    "draft": "draft",
    "open": "open",
    "paid": "paid",
    "void": "void",
    "uncollectible": "uncollectible",
}


def verify_stripe_event(payload: bytes, signature: Optional[str]) -> Dict[str, Any]:
    if not settings.stripe_webhook_secret:
        raise HTTPException(status_code=500, detail="Stripe webhook secret not configured")
    if not signature:
        raise HTTPException(status_code=400, detail="Missing Stripe-Signature header")

    try:
        return stripe.Webhook.construct_event(
            payload, signature, settings.stripe_webhook_secret
        )
    except stripe.error.SignatureVerificationError as exc:
        raise HTTPException(status_code=400, detail="Invalid Stripe signature") from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="Invalid payload") from exc


def _plan_from_price_id(price_id: Optional[str]) -> PlanTier:
    if not price_id:
        return PlanTier.FREE
    if price_id == settings.stripe_price_id_enterprise:
        return PlanTier.ENTERPRISE
    if price_id == settings.stripe_price_id_pro:
        return PlanTier.PRO
    return PlanTier.PRO


def _ts_to_dt(ts: Optional[int]) -> Optional[datetime]:
    if ts is None:
        return None
    return datetime.fromtimestamp(ts, tz=timezone.utc)


async def _get_user_by_id(db: AsyncSession, user_id: str) -> Optional[User]:
    try:
        uid = uuid.UUID(user_id)
    except ValueError:
        return None
    result = await db.execute(select(User).where(User.id == uid))
    return result.scalar_one_or_none()


async def _get_user_by_stripe_customer(db: AsyncSession, customer_id: str) -> Optional[User]:
    result = await db.execute(
        select(Subscription).where(Subscription.stripe_customer_id == customer_id)
    )
    sub = result.scalar_one_or_none()
    if not sub:
        return None
    result = await db.execute(select(User).where(User.id == sub.user_id))
    return result.scalar_one_or_none()


async def _get_active_subscription(db: AsyncSession, user_id: uuid.UUID) -> Optional[Subscription]:
    result = await db.execute(
        select(Subscription).where(
            Subscription.user_id == user_id,
            Subscription.status.in_([
                SubscriptionStatus.ACTIVE,
                SubscriptionStatus.TRIALING,
                SubscriptionStatus.PAST_DUE,
            ]),
        )
    )
    return result.scalar_one_or_none()


async def _get_subscription_by_stripe_id(
    db: AsyncSession, stripe_subscription_id: str
) -> Optional[Subscription]:
    result = await db.execute(
        select(Subscription).where(Subscription.stripe_subscription_id == stripe_subscription_id)
    )
    return result.scalar_one_or_none()


def _apply_stripe_subscription(sub: Subscription, stripe_sub: Dict[str, Any], plan: PlanTier) -> None:
    sub.plan = plan
    sub.status = STRIPE_STATUS_MAP.get(stripe_sub.get("status", "active"), SubscriptionStatus.ACTIVE)
    sub.monthly_credits = PLAN_CREDITS.get(plan, settings.free_monthly_credits)
    sub.stripe_subscription_id = stripe_sub.get("id")
    sub.stripe_customer_id = stripe_sub.get("customer")
    sub.cancel_at_period_end = stripe_sub.get("cancel_at_period_end", False)

    items = stripe_sub.get("items", {}).get("data", [])
    if items:
        sub.stripe_price_id = items[0].get("price", {}).get("id")

    sub.current_period_start = _ts_to_dt(stripe_sub.get("current_period_start"))
    sub.current_period_end = _ts_to_dt(stripe_sub.get("current_period_end"))
    sub.canceled_at = _ts_to_dt(stripe_sub.get("canceled_at"))
    sub.trial_end = _ts_to_dt(stripe_sub.get("trial_end"))


async def _grant_monthly_credits(
    db: AsyncSession, user: User, sub: Subscription, amount: int, grant_key: str
) -> None:
    existing = await db.execute(
        select(Credit).where(
            Credit.user_id == user.id,
            Credit.type == CreditType.MONTHLY_RESET,
        )
    )
    for entry in existing.scalars():
        if entry.metadata_.get("grant_key") == grant_key:
            return

    user.credits_balance += amount
    db.add(
        Credit(
            user_id=user.id,
            amount=amount,
            balance_after=user.credits_balance,
            type=CreditType.MONTHLY_RESET,
            reason="Subscription renewal",
            subscription_id=sub.id,
            metadata_={"grant_key": grant_key},
        )
    )


async def handle_checkout_completed(db: AsyncSession, session: Dict[str, Any]) -> None:
    user_id = session.get("metadata", {}).get("user_id")
    if not user_id:
        return

    user = await _get_user_by_id(db, user_id)
    if not user:
        return

    stripe_sub_id = session.get("subscription")
    customer_id = session.get("customer")
    if not stripe_sub_id:
        return

    if settings.stripe_secret_key:
        stripe.api_key = settings.stripe_secret_key
        stripe_sub = stripe.Subscription.retrieve(stripe_sub_id)
        stripe_sub_dict = stripe_sub.to_dict()
    else:
        plan_str = session.get("metadata", {}).get("plan", "pro")
        stripe_sub_dict = {
            "id": stripe_sub_id,
            "customer": customer_id,
            "status": "active",
            "cancel_at_period_end": False,
            "items": {"data": [{"price": {"id": None}}]},
        }
        plan = PlanTier(plan_str)
        sub = await _get_active_subscription(db, user.id)
        if not sub:
            sub = Subscription(user_id=user.id)
            db.add(sub)
        _apply_stripe_subscription(sub, stripe_sub_dict, plan)
        sub.stripe_customer_id = customer_id
        await db.flush()
        return

    items = stripe_sub_dict.get("items", {}).get("data", [])
    price_id = items[0].get("price", {}).get("id") if items else None
    plan = _plan_from_price_id(price_id)

    sub = await _get_active_subscription(db, user.id)
    if not sub:
        sub = Subscription(user_id=user.id)
        db.add(sub)

    _apply_stripe_subscription(sub, stripe_sub_dict, plan)
    await db.flush()


async def handle_subscription_updated(db: AsyncSession, stripe_sub: Dict[str, Any]) -> None:
    sub = await _get_subscription_by_stripe_id(db, stripe_sub.get("id", ""))
    if not sub:
        customer_id = stripe_sub.get("customer")
        if not customer_id:
            return
        user = await _get_user_by_stripe_customer(db, customer_id)
        if not user:
            return
        sub = await _get_active_subscription(db, user.id)
        if not sub:
            sub = Subscription(user_id=user.id)
            db.add(sub)

    items = stripe_sub.get("items", {}).get("data", [])
    price_id = items[0].get("price", {}).get("id") if items else sub.stripe_price_id
    plan = _plan_from_price_id(price_id)

    _apply_stripe_subscription(sub, stripe_sub, plan)

    if stripe_sub.get("status") == "canceled":
        sub.plan = PlanTier.FREE
        sub.monthly_credits = settings.free_monthly_credits
        sub.stripe_subscription_id = None
        sub.stripe_price_id = None

    await db.flush()


async def handle_subscription_deleted(db: AsyncSession, stripe_sub: Dict[str, Any]) -> None:
    sub = await _get_subscription_by_stripe_id(db, stripe_sub.get("id", ""))
    if not sub:
        return

    sub.status = SubscriptionStatus.CANCELED
    sub.plan = PlanTier.FREE
    sub.monthly_credits = settings.free_monthly_credits
    sub.canceled_at = _ts_to_dt(stripe_sub.get("canceled_at")) or datetime.now(timezone.utc)
    sub.stripe_subscription_id = None
    sub.stripe_price_id = None
    sub.cancel_at_period_end = False
    await db.flush()


async def _upsert_invoice(db: AsyncSession, stripe_invoice: Dict[str, Any]) -> Optional[Invoice]:
    stripe_invoice_id = stripe_invoice.get("id")
    if not stripe_invoice_id:
        return None

    result = await db.execute(
        select(Invoice).where(Invoice.stripe_invoice_id == stripe_invoice_id)
    )
    invoice = result.scalar_one_or_none()

    customer_id = stripe_invoice.get("customer")
    user: Optional[User] = None
    sub: Optional[Subscription] = None

    subscription_id = stripe_invoice.get("subscription")
    if subscription_id:
        sub = await _get_subscription_by_stripe_id(db, subscription_id)

    if sub:
        result = await db.execute(select(User).where(User.id == sub.user_id))
        user = result.scalar_one_or_none()
    elif customer_id:
        user = await _get_user_by_stripe_customer(db, customer_id)

    if not user:
        return None

    status_str = INVOICE_STATUS_MAP.get(stripe_invoice.get("status", "open"), "open")
    status = InvoiceStatus(status_str)

    if invoice:
        invoice.status = status
        invoice.amount_cents = stripe_invoice.get("amount_due", invoice.amount_cents)
        invoice.amount_paid_cents = stripe_invoice.get("amount_paid", invoice.amount_paid_cents)
        invoice.paid_at = _ts_to_dt(stripe_invoice.get("status_transitions", {}).get("paid_at"))
        invoice.hosted_invoice_url = stripe_invoice.get("hosted_invoice_url")
        invoice.invoice_pdf_url = stripe_invoice.get("invoice_pdf")
    else:
        invoice = Invoice(
            user_id=user.id,
            subscription_id=sub.id if sub else None,
            stripe_invoice_id=stripe_invoice_id,
            stripe_customer_id=customer_id,
            amount_cents=stripe_invoice.get("amount_due", 0),
            amount_paid_cents=stripe_invoice.get("amount_paid", 0),
            currency=stripe_invoice.get("currency", "usd"),
            status=status,
            description=stripe_invoice.get("description"),
            invoice_pdf_url=stripe_invoice.get("invoice_pdf"),
            hosted_invoice_url=stripe_invoice.get("hosted_invoice_url"),
            invoice_date=_ts_to_dt(stripe_invoice.get("created")) or datetime.now(timezone.utc),
            paid_at=_ts_to_dt(stripe_invoice.get("status_transitions", {}).get("paid_at")),
            period_start=_ts_to_dt(stripe_invoice.get("period_start")),
            period_end=_ts_to_dt(stripe_invoice.get("period_end")),
        )
        db.add(invoice)

    await db.flush()
    return invoice


async def handle_invoice_paid(db: AsyncSession, stripe_invoice: Dict[str, Any]) -> None:
    invoice = await _upsert_invoice(db, stripe_invoice)
    if not invoice:
        return

    if stripe_invoice.get("billing_reason") not in (
        "subscription_cycle",
        "subscription_create",
        None,
    ):
        return

    sub_id = stripe_invoice.get("subscription")
    if not sub_id:
        return

    sub = await _get_subscription_by_stripe_id(db, sub_id)
    if not sub:
        return

    result = await db.execute(select(User).where(User.id == sub.user_id))
    user = result.scalar_one_or_none()
    if not user:
        return

    meta_key = f"stripe_invoice:{stripe_invoice.get('id')}"
    amount = sub.monthly_credits
    if amount > 0:
        await _grant_monthly_credits(db, user, sub, amount, meta_key)
    await db.flush()


async def handle_invoice_payment_failed(db: AsyncSession, stripe_invoice: Dict[str, Any]) -> None:
    await _upsert_invoice(db, stripe_invoice)

    sub_id = stripe_invoice.get("subscription")
    if not sub_id:
        return

    sub = await _get_subscription_by_stripe_id(db, sub_id)
    if sub:
        sub.status = SubscriptionStatus.PAST_DUE
        await db.flush()


async def handle_stripe_webhook(db: AsyncSession, event: Dict[str, Any]) -> None:
    event_type = event.get("type", "")
    data = event.get("data", {}).get("object", {})

    if event_type == "checkout.session.completed":
        await handle_checkout_completed(db, data)
    elif event_type in ("customer.subscription.created", "customer.subscription.updated"):
        await handle_subscription_updated(db, data)
    elif event_type == "customer.subscription.deleted":
        await handle_subscription_deleted(db, data)
    elif event_type == "invoice.paid":
        await handle_invoice_paid(db, data)
    elif event_type == "invoice.payment_failed":
        await handle_invoice_payment_failed(db, data)
    elif event_type in ("invoice.finalized", "invoice.updated"):
        await _upsert_invoice(db, data)
