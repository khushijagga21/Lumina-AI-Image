# Lumina API

Production-ready FastAPI backend for the AI Photo Generator SaaS.

## Structure

```
backend/
├── app/
│   ├── main.py                 # FastAPI app entry
│   ├── core/
│   │   ├── config.py           # Pydantic settings
│   │   ├── security.py         # Clerk JWT verification
│   │   └── dependencies.py   # Auth + DB deps
│   ├── db/
│   │   ├── base.py
│   │   └── session.py          # Async SQLAlchemy
│   ├── models/                 # SQLAlchemy ORM models
│   ├── schemas/                # Pydantic request/response
│   ├── services/               # Business logic
│   │   ├── auth_service.py
│   │   ├── user_service.py
│   │   ├── upload_service.py
│   │   ├── generation_service.py
│   │   ├── gallery_service.py
│   │   └── billing_service.py
│   └── api/
│       ├── router.py
│       └── v1/
│           ├── auth.py
│           ├── users.py
│           ├── uploads.py
│           ├── generation.py
│           ├── gallery.py
│           └── billing.py
├── requirements.txt
├── Dockerfile
└── .env.example
```

## API Endpoints

### Auth `/api/v1/auth`
| Method | Path | Description |
|--------|------|-------------|
| GET | `/me` | Current user + credits |
| POST | `/sync` | Sync Clerk user to DB |
| POST | `/webhook` | Clerk webhook |

### Users `/api/v1/users`
| Method | Path | Description |
|--------|------|-------------|
| GET | `/me` | User profile |
| PATCH | `/me` | Update profile |
| GET | `/me/credits` | Credit balance |

### Uploads `/api/v1/uploads`
| Method | Path | Description |
|--------|------|-------------|
| POST | `/` | Upload single image |
| POST | `/batch` | Upload multiple images |
| GET | `/` | List uploads |
| DELETE | `/{id}` | Delete upload |

### Generation `/api/v1/generation`
| Method | Path | Description |
|--------|------|-------------|
| POST | `/` | Start generation (202) |
| GET | `/` | List generations |
| GET | `/{id}` | Get generation |
| GET | `/{id}/progress` | Poll progress |
| GET | `/{id}/stream` | SSE progress stream |
| POST | `/{id}/cancel` | Cancel job |

### Gallery `/api/v1/gallery`
| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | Paginated gallery |
| GET | `/{id}` | Single item |
| GET | `/{id}/download` | Signed download URL |
| DELETE | `/{id}` | Delete item |

### Billing `/api/v1/billing`
| Method | Path | Description |
|--------|------|-------------|
| GET | `/plan` | Current plan |
| GET | `/usage` | Credit usage |
| GET | `/invoices` | Invoice history |
| POST | `/checkout` | Stripe checkout |

## Quick Start

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate        # Windows
pip install -r requirements.txt
copy .env.example .env          # fill in values
uvicorn app.main:app --reload --port 8000
```

Open http://localhost:8000/docs

## Database

Run `supabase/schema.sql` in your Supabase SQL editor, then set:

```
DATABASE_URL=postgresql+asyncpg://postgres:PASSWORD@db.PROJECT.supabase.co:5432/postgres
```

## Auth

All protected routes require:

```
Authorization: Bearer <clerk_session_jwt>
```

## Deploy (Railway)

1. Connect repo, set root to `backend`
2. Add env vars from `.env.example`
3. Railway uses `Dockerfile` automatically
4. Set `CORS_ORIGINS` to your Vercel frontend URL
