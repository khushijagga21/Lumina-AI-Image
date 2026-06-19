from datetime import datetime
from typing import Any, Dict, List, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.models import GenerationStatus, PlanTier


class ORMBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ── Auth ──────────────────────────────────────────────────────────────────────

class AuthMeResponse(ORMBase):
    id: UUID
    clerk_id: str
    email: str
    display_name: Optional[str]
    avatar_url: Optional[str]
    plan: PlanTier
    credits: int


class AuthSyncRequest(BaseModel):
    email: Optional[str] = None
    display_name: Optional[str] = None
    avatar_url: Optional[str] = None


class ClerkWebhookEvent(BaseModel):
    type: str
    data: Dict[str, Any]


# ── Users ─────────────────────────────────────────────────────────────────────

class UserProfile(ORMBase):
    id: UUID
    email: str
    display_name: Optional[str]
    avatar_url: Optional[str]
    plan: PlanTier
    credits: int
    monthly_credits: int
    created_at: datetime


class UserUpdate(BaseModel):
    display_name: Optional[str] = Field(None, max_length=255)


class CreditsResponse(BaseModel):
    credits: int
    monthly_credits: int
    plan: PlanTier


# ── Uploads ───────────────────────────────────────────────────────────────────

class UploadResponse(ORMBase):
    id: UUID
    filename: str
    public_url: Optional[str]
    mime_type: str
    size_bytes: int
    width: Optional[int]
    height: Optional[int]
    created_at: datetime


class UploadListResponse(BaseModel):
    items: List[UploadResponse]
    total: int


# ── Generation ────────────────────────────────────────────────────────────────

class GenerationSettings(BaseModel):
    identity_strength: int = Field(85, ge=50, le=100)
    style: str = Field("dslr", pattern="^(dslr|portrait|cinematic)$")
    aspect_ratio: str = Field("4:3", pattern="^(1:1|4:3|16:9|9:16)$")


class GenerationCreate(BaseModel):
    prompt: str = Field(..., min_length=3, max_length=2000)
    reference_upload_ids: List[UUID] = Field(default_factory=list, max_length=10)
    settings: GenerationSettings = Field(default_factory=GenerationSettings)
    conversation_id: Optional[UUID] = None
    parent_generation_id: Optional[UUID] = None


class GenerationResponse(ORMBase):
    id: UUID
    prompt: str
    status: GenerationStatus
    progress: int
    error_message: Optional[str]
    settings: Dict[str, Any]
    result_url: Optional[str]
    created_at: datetime
    completed_at: Optional[datetime]


class GenerationListResponse(BaseModel):
    items: List[GenerationResponse]
    total: int


class GenerationProgressResponse(BaseModel):
    id: UUID
    status: GenerationStatus
    progress: int
    stage_label: str
    result_url: Optional[str] = None
    error_message: Optional[str] = None


# ── Conversations ─────────────────────────────────────────────────────────────

class ConversationCreate(BaseModel):
    title: Optional[str] = "New chat"


class ConversationUpdate(BaseModel):
    title: Optional[str] = None
    is_archived: Optional[bool] = None


class ConversationResponse(ORMBase):
    id: UUID
    title: str
    is_archived: bool
    created_at: datetime
    updated_at: datetime


class ConversationListResponse(BaseModel):
    items: List[ConversationResponse]
    total: int


class MessageCreate(BaseModel):
    content: str = Field(..., min_length=3, max_length=2000)
    reference_upload_ids: List[UUID] = Field(default_factory=list, max_length=10)
    parent_generation_id: Optional[UUID] = None
    settings: GenerationSettings = Field(default_factory=GenerationSettings)


class MessageResponse(ORMBase):
    id: UUID
    role: str
    content: str
    generation_id: Optional[UUID] = None
    upload_ids: List[UUID] = Field(default_factory=list)
    result_url: Optional[str] = None
    generation_status: Optional[str] = None
    generation_progress: Optional[int] = None
    created_at: datetime


class MessageListResponse(BaseModel):
    items: List[MessageResponse]
    total: int


class ChatSendResponse(BaseModel):
    message: MessageResponse
    generation: GenerationResponse


# ── Gallery ───────────────────────────────────────────────────────────────────

class GalleryItem(ORMBase):
    id: UUID
    prompt: str
    result_url: Optional[str]
    status: GenerationStatus
    created_at: datetime
    completed_at: Optional[datetime]


class GalleryListResponse(BaseModel):
    items: List[GalleryItem]
    total: int
    page: int
    page_size: int
    has_more: bool


class GalleryDownloadResponse(BaseModel):
    download_url: str
    expires_in_seconds: int = 3600


# ── Billing ───────────────────────────────────────────────────────────────────

class PlanResponse(BaseModel):
    tier: PlanTier
    name: str
    monthly_credits: int
    price_cents: int
    features: List[str]


class UsageResponse(BaseModel):
    credits_used: int
    credits_remaining: int
    monthly_limit: int
    period_start: datetime
    period_end: datetime


class InvoiceResponse(ORMBase):
    id: UUID
    amount_cents: int
    currency: str
    status: str
    invoice_date: datetime
    hosted_invoice_url: Optional[str] = None
    invoice_pdf_url: Optional[str] = None


class InvoiceListResponse(BaseModel):
    items: List[InvoiceResponse]
    total: int


class CheckoutRequest(BaseModel):
    plan: PlanTier = PlanTier.PRO


class CheckoutResponse(BaseModel):
    checkout_url: str


# ── Common ────────────────────────────────────────────────────────────────────

class StatusResponse(BaseModel):
    message: str


class PublicConfigResponse(BaseModel):
    image_provider: str
    supports_reference_images: bool
    gemini_configured: bool
    dev_fallback_enabled: bool


class ErrorResponse(BaseModel):
    detail: str
