from fastapi import APIRouter, HTTPException, Request

from app.core.dependencies import CurrentUser, DbSession
from app.models import PlanTier
from app.schemas import (
    PlanResponse,
    UsageResponse,
    InvoiceListResponse,
    CheckoutRequest,
    CheckoutResponse,
    StatusResponse,
)
from app.services import billing_service
from app.services.stripe_webhook_service import verify_stripe_event, handle_stripe_webhook

router = APIRouter()


@router.get("/plan", response_model=PlanResponse)
async def get_plan(user: CurrentUser) -> PlanResponse:
    """Get current subscription plan details."""
    return await billing_service.get_current_plan(user)


@router.get("/usage", response_model=UsageResponse)
async def get_usage(user: CurrentUser, db: DbSession) -> UsageResponse:
    """Get credit usage for the current billing period."""
    return await billing_service.get_usage(db, user)


@router.get("/invoices", response_model=InvoiceListResponse)
async def list_invoices(user: CurrentUser, db: DbSession) -> InvoiceListResponse:
    """List billing invoice history."""
    return await billing_service.list_invoices(db, user)


@router.post("/checkout", response_model=CheckoutResponse)
async def create_checkout(
    data: CheckoutRequest,
    user: CurrentUser,
    db: DbSession,
) -> CheckoutResponse:
    """Create a Stripe checkout session to upgrade plan."""
    try:
        return await billing_service.create_checkout_session(db, user, data.plan)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/webhook", response_model=StatusResponse)
async def stripe_webhook(request: Request, db: DbSession) -> StatusResponse:
    """Stripe webhook endpoint — syncs subscriptions and invoices."""
    payload = await request.body()
    signature = request.headers.get("stripe-signature")
    event = verify_stripe_event(payload, signature)
    await handle_stripe_webhook(db, event)
    return StatusResponse(message="Webhook processed")
