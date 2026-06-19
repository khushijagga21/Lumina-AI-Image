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

-- Junction table: generations ↔ reference uploads (normalized)
CREATE TABLE IF NOT EXISTS public.generation_uploads (
  generation_id UUID NOT NULL REFERENCES public.generations(id) ON DELETE CASCADE,
  upload_id     UUID NOT NULL REFERENCES public.uploads(id) ON DELETE CASCADE,
  sort_order    SMALLINT NOT NULL DEFAULT 0,
  PRIMARY KEY (generation_id, upload_id)
);

CREATE INDEX IF NOT EXISTS idx_generation_uploads_upload ON public.generation_uploads (upload_id);
