-- =============================================================================
-- Triggers + SECURITY DEFINER RPCs (financial / auth bootstrap)
-- =============================================================================

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'profiles', 'services', 'orders', 'chats', 'withdraw_requests',
    'identity_verification_requests', 'service_verification_requests',
    'site_settings', 'posts', 'post_comments'
  ]
  LOOP
    EXECUTE format(
      'DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;
       CREATE TRIGGER trg_%I_updated_at
         BEFORE UPDATE ON public.%I
         FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      t, t, t, t
    );
  END LOOP;
END $$;

-- ---------------------------------------------------------------------------
-- Protect role + wallet_balance from client self-service tampering
-- Service role / bypass via SET LOCAL app.bypass_profile_guard = 'on'
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.protect_profile_sensitive_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  bypass TEXT;
  jwt_role TEXT;
BEGIN
  bypass := current_setting('app.bypass_profile_guard', true);
  IF bypass = 'on' THEN
    RETURN NEW;
  END IF;

  -- service_role JWT bypasses (PostgREST sets request.jwt.claim.role)
  BEGIN
    jwt_role := coalesce(
      current_setting('request.jwt.claim.role', true),
      (current_setting('request.jwt.claims', true)::jsonb ->> 'role')
    );
  EXCEPTION WHEN OTHERS THEN
    jwt_role := NULL;
  END;

  IF jwt_role = 'service_role' THEN
    RETURN NEW;
  END IF;

  -- Admins may change others' roles/balances; users cannot change own sensitive cols
  IF NOT public.is_admin() THEN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
      NEW.role := OLD.role;
    END IF;
    IF NEW.wallet_balance IS DISTINCT FROM OLD.wallet_balance THEN
      NEW.wallet_balance := OLD.wallet_balance;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_sensitive ON public.profiles;
CREATE TRIGGER trg_protect_profile_sensitive
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_sensitive_columns();

-- ---------------------------------------------------------------------------
-- Auto-create profile on auth.users insert
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, username, role, created_at, updated_at)
  VALUES (
    NEW.id::text,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'fullName', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'username', NULL),
    CASE
      WHEN COALESCE(NEW.raw_user_meta_data ->> 'role', '') = 'admin' THEN 'admin'
      ELSE 'user'
    END,
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Wallet credit (PayTabs / admin) — service role or admin only
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.recharge_wallet(
  p_user_id TEXT,
  p_amount NUMERIC,
  p_order_id TEXT DEFAULT NULL,
  p_payment_reference TEXT DEFAULT NULL
)
RETURNS public.wallet_transactions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  tx public.wallet_transactions;
  tx_id TEXT;
BEGIN
  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Invalid recharge amount';
  END IF;

  IF NOT (
    public.is_admin()
    OR coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role'
  ) THEN
    RAISE EXCEPTION 'Not authorized to recharge wallet';
  END IF;

  PERFORM set_config('app.bypass_profile_guard', 'on', true);

  UPDATE public.profiles
  SET wallet_balance = wallet_balance + p_amount,
      updated_at = NOW()
  WHERE id = p_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile not found: %', p_user_id;
  END IF;

  tx_id := coalesce(p_order_id, gen_random_uuid()::text);

  INSERT INTO public.wallet_transactions (
    id, order_id, buyer_id, amount, type, status, created_at
  ) VALUES (
    tx_id, p_order_id, p_user_id, p_amount, 'recharge', 'completed', NOW()
  )
  RETURNING * INTO tx;

  RETURN tx;
END;
$$;

REVOKE ALL ON FUNCTION public.recharge_wallet(TEXT, NUMERIC, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.recharge_wallet(TEXT, NUMERIC, TEXT, TEXT) TO service_role;

-- ---------------------------------------------------------------------------
-- Purchase with wallet (atomic)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.purchase_service_with_wallet(
  p_order_id TEXT,
  p_buyer_id TEXT,
  p_seller_id TEXT,
  p_service_id TEXT,
  p_service_title TEXT,
  p_amount NUMERIC,
  p_platform_fee NUMERIC,
  p_seller_amount NUMERIC,
  p_chat_id TEXT DEFAULT NULL,
  p_order_number TEXT DEFAULT NULL
)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  bal NUMERIC;
  ord public.orders;
BEGIN
  IF public.current_uid() IS DISTINCT FROM p_buyer_id AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Invalid amount';
  END IF;

  PERFORM set_config('app.bypass_profile_guard', 'on', true);

  SELECT wallet_balance INTO bal
  FROM public.profiles
  WHERE id = p_buyer_id
  FOR UPDATE;

  IF bal IS NULL THEN
    RAISE EXCEPTION 'Buyer not found';
  END IF;

  IF bal < p_amount THEN
    RAISE EXCEPTION 'Insufficient wallet balance';
  END IF;

  UPDATE public.profiles
  SET wallet_balance = wallet_balance - p_amount, updated_at = NOW()
  WHERE id = p_buyer_id;

  INSERT INTO public.orders (
    id, order_number, service_id, service_title, buyer_id, seller_id,
    amount, total_amount, status, payment_method, chat_id,
    seller_amount, platform_fee, created_at, updated_at
  ) VALUES (
    p_order_id, p_order_number, p_service_id, p_service_title, p_buyer_id, p_seller_id,
    p_amount, p_amount, 'in_progress', 'wallet', p_chat_id,
    p_seller_amount, p_platform_fee, NOW(), NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    status = EXCLUDED.status,
    updated_at = NOW()
  RETURNING * INTO ord;

  INSERT INTO public.wallet_transactions (
    id, order_id, buyer_id, seller_id, amount, seller_amount, commission,
    type, status, created_at
  ) VALUES (
    gen_random_uuid()::text, p_order_id, p_buyer_id, p_seller_id, p_amount,
    p_seller_amount, p_platform_fee, 'purchase', 'completed', NOW()
  );

  RETURN ord;
END;
$$;

GRANT EXECUTE ON FUNCTION public.purchase_service_with_wallet(
  TEXT, TEXT, TEXT, TEXT, TEXT, NUMERIC, NUMERIC, NUMERIC, TEXT, TEXT
) TO authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Complete order → credit seller
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.complete_order_and_credit_seller(
  p_order_id TEXT
)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  ord public.orders;
  credit NUMERIC;
BEGIN
  SELECT * INTO ord FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  IF public.current_uid() IS DISTINCT FROM ord.buyer_id
     AND public.current_uid() IS DISTINCT FROM ord.seller_id
     AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  IF ord.wallet_credited IS TRUE THEN
    RETURN ord;
  END IF;

  credit := coalesce(ord.seller_amount, ord.amount - coalesce(ord.platform_fee, 0), 0);

  PERFORM set_config('app.bypass_profile_guard', 'on', true);

  UPDATE public.profiles
  SET wallet_balance = wallet_balance + credit, updated_at = NOW()
  WHERE id = ord.seller_id;

  UPDATE public.orders
  SET status = 'completed',
      wallet_credited = TRUE,
      completed_at = NOW(),
      updated_at = NOW()
  WHERE id = p_order_id
  RETURNING * INTO ord;

  INSERT INTO public.ledger_transactions (
    id, order_id, seller_id, buyer_id, service_id, amount,
    seller_received, platform_fee, type, status, created_at
  ) VALUES (
    gen_random_uuid()::text, ord.id, ord.seller_id, ord.buyer_id, ord.service_id,
    ord.amount, credit, ord.platform_fee, 'order_completion', 'completed', NOW()
  );

  INSERT INTO public.wallet_transactions (
    id, order_id, buyer_id, seller_id, amount, seller_amount, commission,
    type, status, created_at
  ) VALUES (
    gen_random_uuid()::text, ord.id, ord.buyer_id, ord.seller_id, credit,
    credit, ord.platform_fee, 'release', 'released', NOW()
  );

  RETURN ord;
END;
$$;

GRANT EXECUTE ON FUNCTION public.complete_order_and_credit_seller(TEXT)
  TO authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Approve withdraw (debit wallet + mark request)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.approve_withdraw_request(
  p_request_id TEXT
)
RETURNS public.withdraw_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  req public.withdraw_requests;
  owner_id TEXT;
  bal NUMERIC;
BEGIN
  IF NOT public.is_admin()
     AND coalesce(current_setting('request.jwt.claim.role', true), '') <> 'service_role' THEN
    RAISE EXCEPTION 'Admin only';
  END IF;

  SELECT * INTO req FROM public.withdraw_requests WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Withdraw request not found';
  END IF;

  IF req.status = 'approved' THEN
    RETURN req;
  END IF;

  owner_id := coalesce(req.seller_id, req.user_id);

  PERFORM set_config('app.bypass_profile_guard', 'on', true);

  SELECT wallet_balance INTO bal FROM public.profiles WHERE id = owner_id FOR UPDATE;
  IF bal IS NULL OR bal < req.amount THEN
    RAISE EXCEPTION 'Insufficient balance for withdraw';
  END IF;

  UPDATE public.profiles
  SET wallet_balance = wallet_balance - req.amount, updated_at = NOW()
  WHERE id = owner_id;

  UPDATE public.withdraw_requests
  SET status = 'approved', approved_at = NOW(), updated_at = NOW()
  WHERE id = p_request_id
  RETURNING * INTO req;

  INSERT INTO public.wallet_transactions (
    id, buyer_id, seller_id, amount, type, status, created_at
  ) VALUES (
    gen_random_uuid()::text, owner_id, owner_id, req.amount, 'withdraw', 'completed', NOW()
  );

  RETURN req;
END;
$$;

GRANT EXECUTE ON FUNCTION public.approve_withdraw_request(TEXT) TO service_role;

-- Realtime publication for chat / notifications / orders
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.chats;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.user_presence;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
END $$;
