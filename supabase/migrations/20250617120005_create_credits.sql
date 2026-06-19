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
