# Lumina — AI Image Generation SaaS

A complete ChatGPT/Gemini-style AI image generation platform with chat interface, identity-preserving portraits, gallery, billing, and credits.

## Stack

| Layer | Tech |
|-------|------|
| Frontend | React 19, Vite, Tailwind 4, Clerk |
| Backend | FastAPI, SQLAlchemy, async PostgreSQL |
| Database | Supabase PostgreSQL + Storage |
| Auth | Clerk JWT |
| Billing | Stripe subscriptions + webhooks |
| AI | OpenAI DALL-E 3, custom inference URL, or local preview |

## Quick start

### 1. Database

```bash
cd supabase
# Run migrations in order via Supabase SQL Editor or:
supabase db push
```

### 2. Backend

```bash
cd backend
pip install -r requirements.txt
copy .env.example .env
# Fill in DATABASE_URL, Clerk, Supabase, Stripe, OPENAI_API_KEY (optional)
uvicorn app.main:app --reload --port 8000
```

### 3. Frontend

```bash
cd frontend
npm install
copy .env.example .env
# Set VITE_CLERK_PUBLISHABLE_KEY and VITE_API_BASE_URL
npm run dev
```

Open http://localhost:5173 → Sign up → **Create** tab for chat-style image generation.

## Features

- **Chat UI** — Conversational image generation like ChatGPT/Gemini
- **Reference photos** — Attach images for identity-preserving portraits
- **Real-time progress** — SSE streaming during generation
- **Gallery** — Search, filter, download, delete completed images
- **Credits & billing** — Free tier, Stripe upgrades, invoice history
- **Multi-provider AI** — OpenAI, custom GPU endpoint, or dev preview fallback

## AI configuration

Set one of these in `backend/.env`:

```env
# Option A: OpenAI (ChatGPT-style, recommended)
OPENAI_API_KEY=sk-...
OPENAI_IMAGE_MODEL=dall-e-3

# Option B: Self-hosted FLUX/InstantID endpoint
AI_INFERENCE_URL=https://your-gpu-server.com
AI_INFERENCE_API_KEY=...

# Option C: No keys — uses local preview images (dev only)
```

## API overview

| Endpoint | Description |
|----------|-------------|
| `POST /api/v1/auth/sync` | Sync Clerk user to database |
| `POST /api/v1/conversations` | New chat session |
| `POST /api/v1/conversations/{id}/messages` | Send prompt + generate |
| `GET /api/v1/generation/{id}/stream` | SSE progress |
| `GET /api/v1/gallery` | Paginated gallery |
| `POST /api/v1/billing/checkout` | Stripe upgrade |

## Project structure

```
frontend/          React app (chat UI, gallery, billing)
backend/           FastAPI API + generation pipeline
supabase/          SQL migrations + schema
```
