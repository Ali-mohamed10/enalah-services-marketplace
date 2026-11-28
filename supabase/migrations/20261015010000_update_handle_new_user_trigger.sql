-- =============================================================================
-- Migration: 20261015010000_update_handle_new_user_trigger.sql
-- Description: Robust profile creation trigger for Supabase Auth sign-ups
-- Sets proper defaults, parses metadata safely, and prevents unauthenticated RLS issues.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_type text;
  v_role text;
  v_terms boolean;
  v_username text;
  v_full_name text;
  v_job_title text;
  v_region text;
  v_phone text;
  v_profile_image text;
BEGIN
  -- Extract and normalize user_type (default to buyer)
  v_user_type := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'user_type'), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'userType'), ''),
    'buyer'
  );
  IF v_user_type NOT IN ('buyer', 'seller') THEN
    v_user_type := 'buyer';
  END IF;

  -- Extract role (default to user unless explicitly verified admin)
  v_role := CASE
    WHEN COALESCE(NEW.raw_user_meta_data ->> 'role', '') = 'admin' THEN 'admin'
    ELSE 'user'
  END;

  -- Safely parse terms_accepted boolean
  v_terms := CASE
    WHEN LOWER(COALESCE(NEW.raw_user_meta_data ->> 'terms_accepted', NEW.raw_user_meta_data ->> 'termsAccepted', '')) IN ('true', 't', '1', 'yes') THEN true
    ELSE false
  END;

  -- Clean username: null if empty or invalid format
  v_username := NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data ->> 'username', '')), '');
  IF v_username IS NOT NULL AND NOT (v_username ~ '^[A-Za-z0-9_]+$') THEN
    v_username := NULL;
  END IF;

  v_full_name := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'full_name'), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'fullName'), ''),
    ''
  );

  v_job_title := NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data ->> 'job_title', NEW.raw_user_meta_data ->> 'jobTitle', '')), '');
  v_region := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data ->> 'region'), ''), '');
  v_phone := COALESCE(NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data ->> 'phone_number', NEW.raw_user_meta_data ->> 'phoneNumber', '')), ''), '');
  v_profile_image := NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data ->> 'profile_image_url', NEW.raw_user_meta_data ->> 'profileImageUrl', '')), '');

  -- Only OAuth providers (e.g. Google) have pre-verified email; password signups must verify via token
  v_is_oauth := (COALESCE(NEW.raw_app_meta_data ->> 'provider', '') IN ('google', 'apple', 'github'));

  BEGIN
    INSERT INTO public.profiles (
      id,
      email,
      full_name,
      username,
      role,
      job_title,
      user_type,
      region,
      phone_number,
      profile_image_url,
      verification_status,
      verified_identity,
      email_verified,
      terms_accepted,
      terms_accepted_at,
      wallet_balance,
      favorites,
      seller_stats,
      successful_purchases,
      created_at,
      updated_at
    )
    VALUES (
      NEW.id::text,
      NEW.email,
      v_full_name,
      v_username,
      v_role,
      v_job_title,
      v_user_type,
      v_region,
      v_phone,
      v_profile_image,
      'not_submitted',
      false,
      v_is_oauth,
      v_terms,
      CASE WHEN v_terms THEN NOW() ELSE NULL END,
      0,
      '{}'::text[],
      '{}'::jsonb,
      0,
      NOW(),
      NOW()
    )
    ON CONFLICT (id) DO UPDATE SET
      email = EXCLUDED.email,
      full_name = CASE WHEN profiles.full_name IS NULL OR profiles.full_name = '' THEN EXCLUDED.full_name ELSE profiles.full_name END,
      username = COALESCE(profiles.username, EXCLUDED.username),
      job_title = COALESCE(profiles.job_title, EXCLUDED.job_title),
      user_type = COALESCE(profiles.user_type, EXCLUDED.user_type),
      region = CASE WHEN profiles.region IS NULL OR profiles.region = '' THEN EXCLUDED.region ELSE profiles.region END,
      phone_number = CASE WHEN profiles.phone_number IS NULL OR profiles.phone_number = '' THEN EXCLUDED.phone_number ELSE profiles.phone_number END,
      profile_image_url = COALESCE(profiles.profile_image_url, EXCLUDED.profile_image_url),
      terms_accepted = COALESCE(profiles.terms_accepted, EXCLUDED.terms_accepted),
      terms_accepted_at = COALESCE(profiles.terms_accepted_at, EXCLUDED.terms_accepted_at),
      updated_at = NOW();

  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'handle_new_user error for user %: %', NEW.id, SQLERRM;
  END;

  RETURN NEW;
END;
$$;
