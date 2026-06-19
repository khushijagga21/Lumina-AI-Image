-- =============================================================================
-- Lumina AI Photo Generator — Full Supabase Schema (consolidated)
-- For incremental deploys use: supabase/migrations/*.sql
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── Enums ─────────────────────────────────────────────────────────────────────

CREATE TYPE plan_tier AS ENUM ('free', 'pro', 'enterprise');

CREATE TYPE subscription_status AS ENUM (
  'active', 'trialing', 'past_due', 'canceled', 'incomplete', 'paused'
);

CREATE TYPE credit_type AS ENUM (
  'grant', 'usage', 'refund', 'purchase', 'monthly_reset', 'adjustment'
);

CREATE TYPE generation_status AS ENUM (
  'pending', 'uploading_image', 'detecting_face', 'extracting_identity',
  'generating_photo', 'upscaling_image', 'completed', 'failed', 'cancelled'
);

-- ── users ─────────────────────────────────────────────────────────────────────

CREATE TABLE public.users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clerk_id        VARCHAR(255) NOT NULL UNIQUE,
  email           VARCHAR(320) NOT NULL UNIQUE,
  display_name    VARCHAR(255),
  avatar_url      TEXT,
  credits_balance INTEGER NOT NULL DEFAULT 5 CHECK (credits_balance >= 0),
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  metadata        JSONB NOT NULL DEFAULT '{}',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_clerk_id ON public.users (clerk_id);
CREATE INDEX idx_users_email ON public.users (email);

-- ── subscriptions ─────────────────────────────────────────────────────────────

CREATE TABLE public.subscriptions (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                 UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  plan                    plan_tier NOT NULL DEFAULT 'free',
  status                  subscription_status NOT NULL DEFAULT 'active',
  monthly_credits         INTEGER NOT NULL DEFAULT 5,
  stripe_customer_id      VARCHAR(255),
  stripe_subscription_id  VARCHAR(255) UNIQUE,
  stripe_price_id         VARCHAR(255),
  current_period_start    TIMESTAMPTZ,
  current_period_end      TIMESTAMPTZ,
  cancel_at_period_end    BOOLEAN NOT NULL DEFAULT FALSE,
  canceled_at             TIMESTAMPTZ,
  trial_end               TIMESTAMPTZ,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_subscriptions_user_id ON public.subscriptions (user_id);
CREATE UNIQUE INDEX idx_subscriptions_one_active_per_user
  ON public.subscriptions (user_id)
  WHERE status IN ('active', 'trialing', 'past_due');

-- ── uploads ───────────────────────────────────────────────────────────────────

CREATE TABLE public.uploads (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  filename      VARCHAR(512) NOT NULL,
  storage_path  TEXT NOT NULL,
  public_url    TEXT,
  mime_type     VARCHAR(64) NOT NULL,
  size_bytes    INTEGER NOT NULL CHECK (size_bytes > 0),
  width         INTEGER,
  height        INTEGER,
  is_deleted    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uploads_mime_check CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp'))
);

CREATE INDEX idx_uploads_user_id ON public.uploads (user_id);

-- ── generations ───────────────────────────────────────────────────────────────

CREATE TABLE public.generations (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  prompt                TEXT NOT NULL,
  status                generation_status NOT NULL DEFAULT 'pending',
  progress              INTEGER NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  error_message         TEXT,
  settings              JSONB NOT NULL DEFAULT '{}',
  result_url            TEXT,
  result_storage_path   TEXT,
  result_width          INTEGER,
  result_height         INTEGER,
  credits_used          INTEGER NOT NULL DEFAULT 1,
  completed_at          TIMESTAMPTZ,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_generations_user_id ON public.generations (user_id);
CREATE INDEX idx_generations_status ON public.generations (status);
CREATE INDEX idx_generations_gallery ON public.generations (user_id, created_at DESC)
  WHERE status = 'completed';

CREATE TABLE public.generation_uploads (
  generation_id UUID NOT NULL REFERENCES public.generations(id) ON DELETE CASCADE,
  upload_id     UUID NOT NULL REFERENCES public.uploads(id) ON DELETE CASCADE,
  sort_order    SMALLINT NOT NULL DEFAULT 0,
  PRIMARY KEY (generation_id, upload_id)
);

-- ── credits (ledger) ────────────────────────────────────────────────────────────

CREATE TABLE public.credits (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  amount          INTEGER NOT NULL,
  balance_after   INTEGER NOT NULL CHECK (balance_after >= 0),
  type            credit_type NOT NULL,
  reason          VARCHAR(255) NOT NULL,
  generation_id   UUID REFERENCES public.generations(id) ON DELETE SET NULL,
  subscription_id UUID REFERENCES public.subscriptions(id) ON DELETE SET NULL,
  metadata        JSONB NOT NULL DEFAULT '{}',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_credits_user_id ON public.credits (user_id, created_at DESC);

-- ── invoices ──────────────────────────────────────────────────────────────────

CREATE TYPE invoice_status AS ENUM (
  'draft', 'open', 'paid', 'void', 'uncollectible'
);

CREATE TABLE public.invoices (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  subscription_id     UUID REFERENCES public.subscriptions(id) ON DELETE SET NULL,
  stripe_invoice_id   VARCHAR(255) NOT NULL UNIQUE,
  stripe_customer_id  VARCHAR(255),
  amount_cents        INTEGER NOT NULL CHECK (amount_cents >= 0),
  amount_paid_cents   INTEGER NOT NULL DEFAULT 0,
  currency            VARCHAR(3) NOT NULL DEFAULT 'usd',
  status              invoice_status NOT NULL DEFAULT 'open',
  description         VARCHAR(512),
  invoice_pdf_url     TEXT,
  hosted_invoice_url  TEXT,
  invoice_date        TIMESTAMPTZ NOT NULL,
  paid_at             TIMESTAMPTZ,
  period_start        TIMESTAMPTZ,
  period_end          TIMESTAMPTZ,
  metadata            JSONB NOT NULL DEFAULT '{}',
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_invoices_user_id ON public.invoices (user_id, invoice_date DESC);

-- ── Functions ─────────────────────────────────────────────────────────────────
-- See migrations/20250617120005_create_credits.sql
-- See migrations/20250617120006_triggers_and_rls.sql
