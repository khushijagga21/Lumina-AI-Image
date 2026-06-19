-- ========== 20250617120000_init_extensions_and_enums.sql ==========

-- Migration: extensions and enum types
-- Lumina AI Photo Generator

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

DO $$ BEGIN
  CREATE TYPE plan_tier AS ENUM ('free', 'pro', 'enterprise');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE subscription_status AS ENUM (
    'active',
    'trialing',
    'past_due',
    'canceled',
    'incomplete',
    'paused'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE credit_type AS ENUM (
    'grant',
    'usage',
    'refund',
    'purchase',
    'monthly_reset',
    'adjustment'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE generation_status AS ENUM (
    'pending',
    'uploading_image',
    'detecting_face',
    'extracting_identity',
    'generating_photo',
    'upscaling_image',
    'completed',
    'failed',
    'cancelled'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;



-- ========== 20250617120001_create_users.sql ==========

-- Migration: users table

CREATE TABLE IF NOT EXISTS public.users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clerk_id        VARCHAR(255) NOT NULL,
  email           VARCHAR(320) NOT NULL,
  display_name    VARCHAR(255),
  avatar_url      TEXT,
  credits_balance INTEGER NOT NULL DEFAULT 5 CHECK (credits_balance >= 0),
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  metadata        JSONB NOT NULL DEFAULT '{}',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT users_clerk_id_unique UNIQUE (clerk_id),
  CONSTRAINT users_email_unique UNIQUE (email)
);

CREATE INDEX IF NOT EXISTS idx_users_clerk_id ON public.users (clerk_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON public.users (email);
CREATE INDEX IF NOT EXISTS idx_users_created_at ON public.users (created_at DESC);

COMMENT ON TABLE public.users IS 'Application users synced from Clerk';
COMMENT ON COLUMN public.users.clerk_id IS 'Clerk user ID (JWT sub claim)';
COMMENT ON COLUMN public.users.credits_balance IS 'Current available generation credits';



-- ========== 20250617120002_create_subscriptions.sql ==========

-- Migration: subscriptions table

CREATE TABLE IF NOT EXISTS public.subscriptions (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                 UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  plan                    plan_tier NOT NULL DEFAULT 'free',
  status                  subscription_status NOT NULL DEFAULT 'active',
  monthly_credits         INTEGER NOT NULL DEFAULT 5 CHECK (monthly_credits >= 0),
  stripe_customer_id      VARCHAR(255),
  stripe_subscription_id  VARCHAR(255),
  stripe_price_id         VARCHAR(255),
  current_period_start    TIMESTAMPTZ,
  current_period_end      TIMESTAMPTZ,
  cancel_at_period_end    BOOLEAN NOT NULL DEFAULT FALSE,
  canceled_at             TIMESTAMPTZ,
  trial_end               TIMESTAMPTZ,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT subscriptions_stripe_subscription_unique UNIQUE (stripe_subscription_id)
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON public.subscriptions (user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON public.subscriptions (status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_stripe_customer ON public.subscriptions (stripe_customer_id);

-- One active subscription per user (partial unique index)
CREATE UNIQUE INDEX IF NOT EXISTS idx_subscriptions_one_active_per_user
  ON public.subscriptions (user_id)
  WHERE status IN ('active', 'trialing', 'past_due');

COMMENT ON TABLE public.subscriptions IS 'User billing plans and Stripe subscription state';



-- ========== 20250617120003_create_uploads.sql ==========

-- Migration: uploads table (reference photos)

CREATE TABLE IF NOT EXISTS public.uploads (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  filename      VARCHAR(512) NOT NULL,
  storage_path  TEXT NOT NULL,
  public_url    TEXT,
  mime_type     VARCHAR(64) NOT NULL,
  size_bytes    INTEGER NOT NULL CHECK (size_bytes > 0),
  width         INTEGER CHECK (width IS NULL OR width > 0),
  height        INTEGER CHECK (height IS NULL OR height > 0),
  is_deleted    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT uploads_mime_check CHECK (
    mime_type IN ('image/jpeg', 'image/png', 'image/webp')
  )
);

CREATE INDEX IF NOT EXISTS idx_uploads_user_id ON public.uploads (user_id);
CREATE INDEX IF NOT EXISTS idx_uploads_user_active ON public.uploads (user_id, created_at DESC)
  WHERE is_deleted = FALSE;
CREATE INDEX IF NOT EXISTS idx_uploads_storage_path ON public.uploads (storage_path);

COMMENT ON TABLE public.uploads IS 'User reference photos stored in Supabase Storage';



-- ========== 20250617120004_create_generations.sql ==========

-- Migration: generations table

CREATE TABLE IF NOT EXISTS public.generations (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  prompt                TEXT NOT NULL,
  status                generation_status NOT NULL DEFAULT 'pending',
  progress              INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  error_message         TEXT,
  settings              JSONB NOT NULL DEFAULT '{}',
  result_url            TEXT,
  result_storage_path   TEXT,
  result_width          INTEGER,
  result_height         INTEGER,
  credits_used          INTEGER NOT NULL DEFAULT 1 CHECK (credits_used > 0),
  completed_at          TIMESTAMPTZ,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_generations_user_id ON public.generations (user_id);
CREATE INDEX IF NOT EXISTS idx_generations_status ON public.generations (status);
CREATE INDEX IF NOT EXISTS idx_generations_user_created ON public.generations (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_generations_gallery ON public.generations (user_id, created_at DESC)
  WHERE status = 'completed';

COMMENT ON TABLE public.generations IS 'AI photo generation jobs and results';

-- Junction table: generations â†” reference uploads (normalized)
CREATE TABLE IF NOT EXISTS public.generation_uploads (
  generation_id UUID NOT NULL REFERENCES public.generations(id) ON DELETE CASCADE,
  upload_id     UUID NOT NULL REFERENCES public.uploads(id) ON DELETE CASCADE,
  sort_order    SMALLINT NOT NULL DEFAULT 0,
  PRIMARY KEY (generation_id, upload_id)
);

CREATE INDEX IF NOT EXISTS idx_generation_uploads_upload ON public.generation_uploads (upload_id);



-- ========== 20250617120005_create_credits.sql ==========

-- Migration: credits ledger table

CREATE TABLE IF NOT EXISTS public.credits (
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

CREATE INDEX IF NOT EXISTS idx_credits_user_id ON public.credits (user_id);
CREATE INDEX IF NOT EXISTS idx_credits_user_created ON public.credits (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_credits_type ON public.credits (type);
CREATE INDEX IF NOT EXISTS idx_credits_generation ON public.credits (generation_id)
  WHERE generation_id IS NOT NULL;

COMMENT ON TABLE public.credits IS 'Immutable credit ledger (grants, usage, refunds)';
COMMENT ON COLUMN public.credits.amount IS 'Positive = credit added, negative = credit consumed';

-- Atomic credit deduction function
CREATE OR REPLACE FUNCTION public.deduct_user_credit(
  p_user_id UUID,
  p_amount INTEGER DEFAULT 1,
  p_reason VARCHAR DEFAULT 'generation',
  p_generation_id UUID DEFAULT NULL
)
RETURNS public.credits
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_balance INTEGER;
  v_entry public.credits;
BEGIN
  IF p_amount <= 0 THEN
    RAISE EXCEPTION 'deduction amount must be positive';
  END IF;

  SELECT credits_balance INTO v_balance
  FROM public.users
  WHERE id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'user not found';
  END IF;

  IF v_balance < p_amount THEN
    RAISE EXCEPTION 'insufficient credits';
  END IF;

  UPDATE public.users
  SET credits_balance = credits_balance - p_amount,
      updated_at = NOW()
  WHERE id = p_user_id
  RETURNING credits_balance INTO v_balance;

  INSERT INTO public.credits (user_id, amount, balance_after, type, reason, generation_id)
  VALUES (p_user_id, -p_amount, v_balance, 'usage', p_reason, p_generation_id)
  RETURNING * INTO v_entry;

  RETURN v_entry;
END;
$$;

-- Grant monthly credits on subscription renewal
CREATE OR REPLACE FUNCTION public.grant_monthly_credits(
  p_user_id UUID,
  p_amount INTEGER,
  p_subscription_id UUID DEFAULT NULL
)
RETURNS public.credits
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_balance INTEGER;
  v_entry public.credits;
BEGIN
  UPDATE public.users
  SET credits_balance = credits_balance + p_amount,
      updated_at = NOW()
  WHERE id = p_user_id
  RETURNING credits_balance INTO v_balance;

  INSERT INTO public.credits (user_id, amount, balance_after, type, reason, subscription_id)
  VALUES (p_user_id, p_amount, v_balance, 'monthly_reset', 'Monthly credit grant', p_subscription_id)
  RETURNING * INTO v_entry;

  RETURN v_entry;
END;
$$;



-- ========== 20250617120006_triggers_and_rls.sql ==========

-- Migration: triggers, updated_at, and row-level security

-- â”€â”€ updated_at trigger â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_users_updated_at ON public.users;
CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_subscriptions_updated_at ON public.subscriptions;
CREATE TRIGGER trg_subscriptions_updated_at
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_uploads_updated_at ON public.uploads;
CREATE TRIGGER trg_uploads_updated_at
  BEFORE UPDATE ON public.uploads
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_generations_updated_at ON public.generations;
CREATE TRIGGER trg_generations_updated_at
  BEFORE UPDATE ON public.generations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- â”€â”€ auto-create free subscription on user insert â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.subscriptions (user_id, plan, status, monthly_credits)
  VALUES (NEW.id, 'free', 'active', 5);

  INSERT INTO public.credits (user_id, amount, balance_after, type, reason)
  VALUES (NEW.id, 5, NEW.credits_balance, 'grant', 'Welcome credits');

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_users_after_insert ON public.users;
CREATE TRIGGER trg_users_after_insert
  AFTER INSERT ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- â”€â”€ helper: resolve clerk_id from JWT â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
-- Works when Supabase is configured to accept Clerk JWTs (sub = clerk_id)

CREATE OR REPLACE FUNCTION public.current_clerk_id()
RETURNS TEXT
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(auth.jwt() ->> 'sub', '');
$$;

CREATE OR REPLACE FUNCTION public.current_user_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.users WHERE clerk_id = public.current_clerk_id() LIMIT 1;
$$;

-- â”€â”€ Row Level Security â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.generations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.generation_uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credits ENABLE ROW LEVEL SECURITY;

-- Users: read/update own row
DROP POLICY IF EXISTS users_select_own ON public.users;
CREATE POLICY users_select_own ON public.users
  FOR SELECT USING (clerk_id = public.current_clerk_id());

DROP POLICY IF EXISTS users_update_own ON public.users;
CREATE POLICY users_update_own ON public.users
  FOR UPDATE USING (clerk_id = public.current_clerk_id());

-- Service role bypasses RLS; inserts handled by backend/webhook

-- Subscriptions: read own
DROP POLICY IF EXISTS subscriptions_select_own ON public.subscriptions;
CREATE POLICY subscriptions_select_own ON public.subscriptions
  FOR SELECT USING (user_id = public.current_user_id());

-- Uploads: full CRUD on own rows
DROP POLICY IF EXISTS uploads_select_own ON public.uploads;
CREATE POLICY uploads_select_own ON public.uploads
  FOR SELECT USING (user_id = public.current_user_id());

DROP POLICY IF EXISTS uploads_insert_own ON public.uploads;
CREATE POLICY uploads_insert_own ON public.uploads
  FOR INSERT WITH CHECK (user_id = public.current_user_id());

DROP POLICY IF EXISTS uploads_update_own ON public.uploads;
CREATE POLICY uploads_update_own ON public.uploads
  FOR UPDATE USING (user_id = public.current_user_id());

DROP POLICY IF EXISTS uploads_delete_own ON public.uploads;
CREATE POLICY uploads_delete_own ON public.uploads
  FOR DELETE USING (user_id = public.current_user_id());

-- Generations: read own + insert own
DROP POLICY IF EXISTS generations_select_own ON public.generations;
CREATE POLICY generations_select_own ON public.generations
  FOR SELECT USING (user_id = public.current_user_id());

DROP POLICY IF EXISTS generations_insert_own ON public.generations;
CREATE POLICY generations_insert_own ON public.generations
  FOR INSERT WITH CHECK (user_id = public.current_user_id());

DROP POLICY IF EXISTS generations_update_own ON public.generations;
CREATE POLICY generations_update_own ON public.generations
  FOR UPDATE USING (user_id = public.current_user_id());

-- Generation uploads: via generation ownership
DROP POLICY IF EXISTS generation_uploads_select_own ON public.generation_uploads;
CREATE POLICY generation_uploads_select_own ON public.generation_uploads
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.generations g
      WHERE g.id = generation_id AND g.user_id = public.current_user_id()
    )
  );

DROP POLICY IF EXISTS generation_uploads_insert_own ON public.generation_uploads;
CREATE POLICY generation_uploads_insert_own ON public.generation_uploads
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.generations g
      WHERE g.id = generation_id AND g.user_id = public.current_user_id()
    )
  );

-- Credits: read own ledger
DROP POLICY IF EXISTS credits_select_own ON public.credits;
CREATE POLICY credits_select_own ON public.credits
  FOR SELECT USING (user_id = public.current_user_id());



-- ========== 20250617120007_storage_policies.sql ==========

-- Migration: Supabase Storage bucket and policies for reference uploads

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'uploads',
  'uploads',
  FALSE,
  10485760,  -- 10 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Users can upload to their own folder: uploads/{user_id}/*
DROP POLICY IF EXISTS storage_uploads_insert ON storage.objects;
CREATE POLICY storage_uploads_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'uploads'
    AND (storage.foldername(name))[1] = public.current_user_id()::text
  );

DROP POLICY IF EXISTS storage_uploads_select ON storage.objects;
CREATE POLICY storage_uploads_select ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'uploads'
    AND (storage.foldername(name))[1] = public.current_user_id()::text
  );

DROP POLICY IF EXISTS storage_uploads_delete ON storage.objects;
CREATE POLICY storage_uploads_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'uploads'
    AND (storage.foldername(name))[1] = public.current_user_id()::text
  );

-- Generated results bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'generations',
  'generations',
  FALSE,
  52428800,  -- 50 MB
  ARRAY['image/png', 'image/jpeg', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS storage_generations_select ON storage.objects;
CREATE POLICY storage_generations_select ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'generations'
    AND (storage.foldername(name))[1] = public.current_user_id()::text
  );



-- ========== 20250617120008_create_invoices.sql ==========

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



-- ========== 20250617120009_create_conversations.sql ==========

-- Migration: conversations + messages (chat-style sessions)

CREATE TYPE message_role AS ENUM ('user', 'assistant', 'system');

CREATE TABLE IF NOT EXISTS public.conversations (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title       VARCHAR(255) NOT NULL DEFAULT 'New chat',
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conversations_user_id ON public.conversations (user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.messages (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id  UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  role             message_role NOT NULL,
  content          TEXT NOT NULL,
  generation_id    UUID REFERENCES public.generations(id) ON DELETE SET NULL,
  upload_ids       UUID[] NOT NULL DEFAULT '{}',
  metadata         JSONB NOT NULL DEFAULT '{}',
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation ON public.messages (conversation_id, created_at);

ALTER TABLE public.generations
  ADD COLUMN IF NOT EXISTS conversation_id UUID REFERENCES public.conversations(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS parent_generation_id UUID REFERENCES public.generations(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_generations_conversation ON public.generations (conversation_id);

DROP TRIGGER IF EXISTS trg_conversations_updated_at ON public.conversations;
CREATE TRIGGER trg_conversations_updated_at
  BEFORE UPDATE ON public.conversations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS conversations_select_own ON public.conversations;
CREATE POLICY conversations_select_own ON public.conversations
  FOR SELECT USING (user_id = public.current_user_id());

DROP POLICY IF EXISTS conversations_insert_own ON public.conversations;
CREATE POLICY conversations_insert_own ON public.conversations
  FOR INSERT WITH CHECK (user_id = public.current_user_id());

DROP POLICY IF EXISTS conversations_update_own ON public.conversations;
CREATE POLICY conversations_update_own ON public.conversations
  FOR UPDATE USING (user_id = public.current_user_id());

DROP POLICY IF EXISTS conversations_delete_own ON public.conversations;
CREATE POLICY conversations_delete_own ON public.conversations
  FOR DELETE USING (user_id = public.current_user_id());

DROP POLICY IF EXISTS messages_select_own ON public.messages;
CREATE POLICY messages_select_own ON public.messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id AND c.user_id = public.current_user_id()
    )
  );

DROP POLICY IF EXISTS messages_insert_own ON public.messages;
CREATE POLICY messages_insert_own ON public.messages
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id AND c.user_id = public.current_user_id()
    )
  );



