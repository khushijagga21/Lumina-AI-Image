-- Migration: triggers, updated_at, and row-level security

-- ── updated_at trigger ────────────────────────────────────────────────────────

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

-- ── auto-create free subscription on user insert ─────────────────────────────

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

-- ── helper: resolve clerk_id from JWT ────────────────────────────────────────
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

-- ── Row Level Security ────────────────────────────────────────────────────────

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
