-- Migration: invoices table (Stripe billing history)

CREATE TYPE invoice_status AS ENUM (
  'draft', 'open', 'paid', 'void', 'uncollectible'
);

CREATE TABLE IF NOT EXISTS public.invoices (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  subscription_id     UUID REFERENCES public.subscriptions(id) ON DELETE SET NULL,
  stripe_invoice_id   VARCHAR(255) NOT NULL,
  stripe_customer_id  VARCHAR(255),
  amount_cents        INTEGER NOT NULL CHECK (amount_cents >= 0),
  amount_paid_cents   INTEGER NOT NULL DEFAULT 0 CHECK (amount_paid_cents >= 0),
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
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT invoices_stripe_invoice_unique UNIQUE (stripe_invoice_id)
);

CREATE INDEX IF NOT EXISTS idx_invoices_user_id ON public.invoices (user_id);
CREATE INDEX IF NOT EXISTS idx_invoices_user_date ON public.invoices (user_id, invoice_date DESC);
CREATE INDEX IF NOT EXISTS idx_invoices_stripe_customer ON public.invoices (stripe_customer_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON public.invoices (status);

COMMENT ON TABLE public.invoices IS 'Stripe invoice records synced via webhooks';

-- updated_at trigger
DROP TRIGGER IF EXISTS trg_invoices_updated_at ON public.invoices;
CREATE TRIGGER trg_invoices_updated_at
  BEFORE UPDATE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- RLS
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS invoices_select_own ON public.invoices;
CREATE POLICY invoices_select_own ON public.invoices
  FOR SELECT USING (user_id = public.current_user_id());
