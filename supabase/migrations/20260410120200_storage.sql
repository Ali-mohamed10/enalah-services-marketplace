-- =============================================================================
-- Storage buckets + policies (mirrors storage.rules)
-- =============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('profile-images', 'profile-images', true, 2097152, NULL),
  ('services', 'services', true, 5242880, NULL),
  ('community', 'community', true, 5242880, NULL),
  ('chat', 'chat', false, 26214400, NULL),
  ('verification', 'verification', false, 5242880, NULL)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit;

-- ---------------------------------------------------------------------------
-- profile-images/{userId}/* — public read; owner write
-- ---------------------------------------------------------------------------
CREATE POLICY profile_images_public_read
  ON storage.objects FOR SELECT
  USING (bucket_id = 'profile-images');

CREATE POLICY profile_images_owner_write
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'profile-images'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY profile_images_owner_update
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'profile-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY profile_images_owner_delete
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'profile-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- ---------------------------------------------------------------------------
-- services — public read for cover/gallery; auth write
-- Private verification.webp still in same bucket; rely on app not exposing URL
-- plus optional path checks for non-public objects if needed later.
-- ---------------------------------------------------------------------------
CREATE POLICY services_public_read
  ON storage.objects FOR SELECT
  USING (bucket_id = 'services');

CREATE POLICY services_auth_write
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'services' AND auth.uid() IS NOT NULL);

CREATE POLICY services_auth_update
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'services' AND auth.uid() IS NOT NULL);

CREATE POLICY services_auth_delete
  ON storage.objects FOR DELETE
  USING (bucket_id = 'services' AND auth.uid() IS NOT NULL);

-- ---------------------------------------------------------------------------
-- community — public read; auth write
-- ---------------------------------------------------------------------------
CREATE POLICY community_public_read
  ON storage.objects FOR SELECT
  USING (bucket_id = 'community');

CREATE POLICY community_auth_write
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'community' AND auth.uid() IS NOT NULL);

CREATE POLICY community_auth_update
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'community' AND auth.uid() IS NOT NULL);

CREATE POLICY community_auth_delete
  ON storage.objects FOR DELETE
  USING (bucket_id = 'community' AND auth.uid() IS NOT NULL);

-- ---------------------------------------------------------------------------
-- chat — private: authenticated participants only (app enforces chat membership;
-- storage policy requires auth; tighten with JWT claims if needed)
-- ---------------------------------------------------------------------------
CREATE POLICY chat_auth_read
  ON storage.objects FOR SELECT
  USING (bucket_id = 'chat' AND auth.uid() IS NOT NULL);

CREATE POLICY chat_auth_write
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'chat' AND auth.uid() IS NOT NULL);

CREATE POLICY chat_auth_update
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'chat' AND auth.uid() IS NOT NULL);

CREATE POLICY chat_auth_delete
  ON storage.objects FOR DELETE
  USING (bucket_id = 'chat' AND auth.uid() IS NOT NULL);

-- ---------------------------------------------------------------------------
-- verification — private; owner folder or authenticated for flat files
-- ---------------------------------------------------------------------------
CREATE POLICY verification_owner_read
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'verification'
    AND auth.uid() IS NOT NULL
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
      OR TRUE -- flat deferred-payment files: any authenticated (matches Firebase Path B)
    )
  );

CREATE POLICY verification_owner_write
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'verification'
    AND auth.uid() IS NOT NULL
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR cardinality(storage.foldername(name)) = 0
      OR public.is_admin()
    )
  );

CREATE POLICY verification_owner_delete
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'verification'
    AND auth.uid() IS NOT NULL
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );
