-- Add verification_data column to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS verification_data JSONB DEFAULT '{}'::jsonb;

COMMENT ON COLUMN public.profiles.verification_data IS
  'Legacy verification metadata cached on user profile for fast access.';
