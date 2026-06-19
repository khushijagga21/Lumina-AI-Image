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
