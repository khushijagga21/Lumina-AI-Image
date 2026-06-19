-- Dev seed data (optional — run after migrations in local/staging only)

-- Example user (replace clerk_id with a real test user)
INSERT INTO public.users (id, clerk_id, email, display_name, credits_balance)
VALUES (
  'a0000000-0000-4000-8000-000000000001',
  'user_dev_test_001',
  'dev@lumina.test',
  'Dev User',
  10
)
ON CONFLICT (clerk_id) DO NOTHING;

-- Subscription is auto-created by trigger; update to pro for testing
UPDATE public.subscriptions
SET plan = 'pro', monthly_credits = 100, status = 'active'
WHERE user_id = 'a0000000-0000-4000-8000-000000000001';
