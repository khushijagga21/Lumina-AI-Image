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
