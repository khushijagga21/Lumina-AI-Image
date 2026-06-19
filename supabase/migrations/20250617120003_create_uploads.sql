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
