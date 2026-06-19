# Supabase Database

PostgreSQL schema for the Lumina AI Photo Generator SaaS.

## Tables

| Table | Purpose |
|-------|---------|
| `users` | Clerk-synced accounts + credit balance |
| `subscriptions` | Plan tier, Stripe IDs, billing period |
| `uploads` | Reference photos (Supabase Storage metadata) |
| `generations` | AI generation jobs and results |
| `generation_uploads` | Many-to-many: generations ↔ reference uploads |
| `credits` | Immutable credit ledger (grants, usage, refunds) |
| `invoices` | Stripe invoice history synced via webhooks |

## Migrations

Applied in order:

```
migrations/
├── 20250617120000_init_extensions_and_enums.sql
├── 20250617120001_create_users.sql
├── 20250617120002_create_subscriptions.sql
├── 20250617120003_create_uploads.sql
├── 20250617120004_create_generations.sql
├── 20250617120005_create_credits.sql      # + deduct/grant functions
├── 20250617120006_triggers_and_rls.sql    # updated_at, RLS policies
├── 20250617120007_storage_policies.sql    # Storage buckets
└── 20250617120008_create_invoices.sql     # Stripe invoices + RLS
```

## Apply migrations

### Option A — Supabase CLI (recommended)

```bash
npm install -g supabase
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```

### Option B — SQL Editor

Run each file in `migrations/` in order in the Supabase Dashboard → SQL Editor.

### Option C — Single file

Run `schema.sql` then run migrations `005`–`007` for functions, RLS, and storage.

## Seed data

```bash
# After migrations, in SQL Editor:
\i seed.sql
```

## Entity relationships

```
users
 ├── subscriptions (1:N, one active per user)
 ├── uploads (1:N)
 ├── generations (1:N)
 │    └── generation_uploads ── uploads
 └── credits (1:N ledger)
 └── invoices (1:N billing history)
```

## Stripe webhooks

Configure in Stripe Dashboard → Developers → Webhooks:

**Endpoint:** `https://your-api.com/api/v1/billing/webhook`

**Events to subscribe:**
- `checkout.session.completed`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `invoice.paid`
- `invoice.payment_failed`
- `invoice.finalized`

Set `STRIPE_WEBHOOK_SECRET` in backend `.env` to the signing secret from Stripe.

For local dev, use the Stripe CLI:

```bash
stripe listen --forward-to localhost:8000/api/v1/billing/webhook
```

## Credit system

- `users.credits_balance` — current spendable balance
- `credits` — append-only ledger
- `deduct_user_credit(user_id, amount, reason, generation_id)` — atomic deduction
- `grant_monthly_credits(user_id, amount, subscription_id)` — monthly reset

## Row Level Security

RLS is enabled on all tables. Policies use `auth.jwt() ->> 'sub'` (Clerk user ID).

The FastAPI backend uses the **service role key** and bypasses RLS.

## Storage buckets

| Bucket | Purpose | Max size |
|--------|---------|----------|
| `uploads` | Reference photos | 10 MB |
| `generations` | Generated results | 50 MB |

Paths: `{user_id}/{file_id}.{ext}`
