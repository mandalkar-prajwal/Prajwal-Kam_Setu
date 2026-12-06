-- ==============================================================================
-- KAAM-SETU AI — 003_storage_buckets.sql
-- Supabase Storage buckets and security policies
-- ==============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('avatars', 'avatars', TRUE, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('portfolios', 'portfolios', TRUE, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('verification-docs', 'verification-docs', FALSE, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
ON CONFLICT (id) DO NOTHING;

-- Public read for avatars and portfolios
CREATE POLICY "avatars_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

CREATE POLICY "portfolios_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'portfolios');

-- Authenticated upload only inside user's own folder: <auth.uid()>/...
CREATE POLICY "user_upload_own_folder"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id IN ('avatars', 'portfolios', 'verification-docs')
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "user_update_own_folder"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id IN ('avatars', 'portfolios', 'verification-docs')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "user_delete_own_folder"
  ON storage.objects FOR DELETE
  USING (
    bucket_id IN ('avatars', 'portfolios', 'verification-docs')
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
  );

-- Verification docs: readable only by owner or admin
CREATE POLICY "verification_docs_restricted_read"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'verification-docs'
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
  );
