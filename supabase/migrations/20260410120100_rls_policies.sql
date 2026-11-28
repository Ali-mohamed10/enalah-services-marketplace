-- =============================================================================
-- Row Level Security — Enalah Marketplace
-- =============================================================================
-- Policies mirror Firebase ownership / participant / admin patterns.
-- Financial fields (wallet_balance, role) are additionally guarded by triggers
-- in 20260410120300_functions_triggers.sql. Service-role bypasses RLS.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_uid()
RETURNS TEXT
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(auth.uid()::text, '');
$$;

CREATE OR REPLACE FUNCTION public.is_chat_participant(p_chat_id TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.chats c
    WHERE c.id = p_chat_id
      AND (
        public.current_uid() = ANY (c.participants)
        OR public.current_uid() = c.buyer_id
        OR public.current_uid() = c.seller_id
        OR public.is_admin()
      )
  );
$$;

-- ---------------------------------------------------------------------------
-- Enable RLS on all application tables
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_read_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ledger_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.withdraw_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payout_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.problem_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.identity_verification_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.identity_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_verification_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discount_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_presence ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- profiles
-- =============================================================================
CREATE POLICY profiles_select_public
  ON public.profiles FOR SELECT
  USING (true);

CREATE POLICY profiles_insert_own
  ON public.profiles FOR INSERT
  WITH CHECK (id = public.current_uid());

CREATE POLICY profiles_update_own
  ON public.profiles FOR UPDATE
  USING (id = public.current_uid() OR public.is_admin())
  WITH CHECK (id = public.current_uid() OR public.is_admin());

CREATE POLICY profiles_delete_admin
  ON public.profiles FOR DELETE
  USING (public.is_admin() OR id = public.current_uid());

-- =============================================================================
-- services
-- =============================================================================
CREATE POLICY services_select
  ON public.services FOR SELECT
  USING (
    status = 'published'
    OR user_id = public.current_uid()
    OR public.is_admin()
  );

CREATE POLICY services_insert_own
  ON public.services FOR INSERT
  WITH CHECK (user_id = public.current_uid() OR public.is_admin());

CREATE POLICY services_update_own
  ON public.services FOR UPDATE
  USING (user_id = public.current_uid() OR public.is_admin())
  WITH CHECK (user_id = public.current_uid() OR public.is_admin());

CREATE POLICY services_delete_own
  ON public.services FOR DELETE
  USING (user_id = public.current_uid() OR public.is_admin());

-- =============================================================================
-- service_views
-- =============================================================================
CREATE POLICY service_views_select
  ON public.service_views FOR SELECT
  USING (
    viewer_id = public.current_uid()
    OR EXISTS (
      SELECT 1 FROM public.services s
      WHERE s.id = service_id AND s.user_id = public.current_uid()
    )
    OR public.is_admin()
  );

CREATE POLICY service_views_upsert_own
  ON public.service_views FOR INSERT
  WITH CHECK (viewer_id = public.current_uid());

CREATE POLICY service_views_update_own
  ON public.service_views FOR UPDATE
  USING (viewer_id = public.current_uid())
  WITH CHECK (viewer_id = public.current_uid());

-- =============================================================================
-- orders
-- =============================================================================
CREATE POLICY orders_select_parties
  ON public.orders FOR SELECT
  USING (
    buyer_id = public.current_uid()
    OR seller_id = public.current_uid()
    OR public.is_admin()
  );

-- Client inserts are limited; wallet purchases go through RPCs.
CREATE POLICY orders_insert_buyer
  ON public.orders FOR INSERT
  WITH CHECK (buyer_id = public.current_uid() OR public.is_admin());

CREATE POLICY orders_update_parties
  ON public.orders FOR UPDATE
  USING (
    buyer_id = public.current_uid()
    OR seller_id = public.current_uid()
    OR public.is_admin()
  )
  WITH CHECK (
    buyer_id = public.current_uid()
    OR seller_id = public.current_uid()
    OR public.is_admin()
  );

CREATE POLICY orders_delete_admin
  ON public.orders FOR DELETE
  USING (public.is_admin());

-- =============================================================================
-- chats / messages / read state
-- =============================================================================
CREATE POLICY chats_select_participants
  ON public.chats FOR SELECT
  USING (
    public.current_uid() = ANY (participants)
    OR buyer_id = public.current_uid()
    OR seller_id = public.current_uid()
    OR public.is_admin()
  );

CREATE POLICY chats_insert_participant
  ON public.chats FOR INSERT
  WITH CHECK (
    public.current_uid() = ANY (participants)
    OR buyer_id = public.current_uid()
    OR seller_id = public.current_uid()
    OR public.is_admin()
  );

CREATE POLICY chats_update_participants
  ON public.chats FOR UPDATE
  USING (
    public.current_uid() = ANY (participants)
    OR buyer_id = public.current_uid()
    OR seller_id = public.current_uid()
    OR public.is_admin()
  );

CREATE POLICY messages_select_participants
  ON public.messages FOR SELECT
  USING (public.is_chat_participant(chat_id));

CREATE POLICY messages_insert_participants
  ON public.messages FOR INSERT
  WITH CHECK (
    public.is_chat_participant(chat_id)
    AND (sender_id = public.current_uid() OR sender_id = 'system' OR public.is_admin())
  );

CREATE POLICY messages_update_participants
  ON public.messages FOR UPDATE
  USING (public.is_chat_participant(chat_id));

CREATE POLICY chat_read_state_own
  ON public.chat_read_state FOR ALL
  USING (user_id = public.current_uid() OR public.is_admin())
  WITH CHECK (user_id = public.current_uid() OR public.is_admin());

-- =============================================================================
-- Financial tables — read own; writes via RPC / service role
-- =============================================================================
CREATE POLICY ledger_select_parties
  ON public.ledger_transactions FOR SELECT
  USING (
    buyer_id = public.current_uid()
    OR seller_id = public.current_uid()
    OR public.is_admin()
  );

CREATE POLICY wallet_tx_select_own
  ON public.wallet_transactions FOR SELECT
  USING (
    buyer_id = public.current_uid()
    OR seller_id = public.current_uid()
    OR public.is_admin()
  );

-- No INSERT/UPDATE/DELETE policies for wallet/ledger for authenticated users
-- (service role and SECURITY DEFINER functions only).

-- =============================================================================
-- notifications
-- =============================================================================
CREATE POLICY notifications_select_own
  ON public.notifications FOR SELECT
  USING (
    user_id = public.current_uid()
    OR (role = 'admin' AND public.is_admin())
    OR public.is_admin()
  );

CREATE POLICY notifications_insert_authenticated
  ON public.notifications FOR INSERT
  WITH CHECK (public.current_uid() IS NOT NULL);

CREATE POLICY notifications_update_own
  ON public.notifications FOR UPDATE
  USING (
    user_id = public.current_uid()
    OR (role = 'admin' AND public.is_admin())
    OR public.is_admin()
  );

-- =============================================================================
-- reviews
-- =============================================================================
CREATE POLICY reviews_select_public
  ON public.reviews FOR SELECT
  USING (true);

CREATE POLICY reviews_insert_buyer
  ON public.reviews FOR INSERT
  WITH CHECK (buyer_id = public.current_uid());

CREATE POLICY reviews_update_admin
  ON public.reviews FOR UPDATE
  USING (public.is_admin());

CREATE POLICY reviews_delete_admin
  ON public.reviews FOR DELETE
  USING (public.is_admin() OR buyer_id = public.current_uid());

-- =============================================================================
-- withdraw_requests
-- =============================================================================
CREATE POLICY withdraw_select_own
  ON public.withdraw_requests FOR SELECT
  USING (
    user_id = public.current_uid()
    OR seller_id = public.current_uid()
    OR public.is_admin()
  );

CREATE POLICY withdraw_insert_own
  ON public.withdraw_requests FOR INSERT
  WITH CHECK (
    user_id = public.current_uid()
    OR seller_id = public.current_uid()
  );

CREATE POLICY withdraw_update_admin
  ON public.withdraw_requests FOR UPDATE
  USING (public.is_admin());

-- =============================================================================
-- payout_logs — admin only
-- =============================================================================
CREATE POLICY payout_logs_admin
  ON public.payout_logs FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- =============================================================================
-- contact / notes / problem reports
-- =============================================================================
CREATE POLICY contact_insert_anyone
  ON public.contact_messages FOR INSERT
  WITH CHECK (true);

CREATE POLICY contact_select_admin
  ON public.contact_messages FOR SELECT
  USING (public.is_admin());

CREATE POLICY contact_update_admin
  ON public.contact_messages FOR UPDATE
  USING (public.is_admin());

CREATE POLICY customer_notes_insert_anyone
  ON public.customer_notes FOR INSERT
  WITH CHECK (true);

CREATE POLICY customer_notes_select_admin
  ON public.customer_notes FOR SELECT
  USING (public.is_admin());

CREATE POLICY customer_notes_update_admin
  ON public.customer_notes FOR UPDATE
  USING (public.is_admin());

CREATE POLICY problem_reports_select_parties
  ON public.problem_reports FOR SELECT
  USING (
    buyer_id = public.current_uid()
    OR seller_id = public.current_uid()
    OR public.is_admin()
  );

CREATE POLICY problem_reports_insert_buyer
  ON public.problem_reports FOR INSERT
  WITH CHECK (buyer_id = public.current_uid());

CREATE POLICY problem_reports_update_admin
  ON public.problem_reports FOR UPDATE
  USING (public.is_admin());

-- =============================================================================
-- identity / service verification
-- =============================================================================
CREATE POLICY identity_req_select
  ON public.identity_verification_requests FOR SELECT
  USING (user_id = public.current_uid() OR public.is_admin());

CREATE POLICY identity_req_insert
  ON public.identity_verification_requests FOR INSERT
  WITH CHECK (user_id = public.current_uid());

CREATE POLICY identity_req_update
  ON public.identity_verification_requests FOR UPDATE
  USING (user_id = public.current_uid() OR public.is_admin());

CREATE POLICY identity_docs_select
  ON public.identity_documents FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.identity_verification_requests r
      WHERE r.id = request_id AND r.user_id = public.current_uid()
    )
  );

CREATE POLICY identity_docs_insert
  ON public.identity_documents FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.identity_verification_requests r
      WHERE r.id = request_id AND r.user_id = public.current_uid()
    )
    OR public.is_admin()
  );

CREATE POLICY service_ver_select
  ON public.service_verification_requests FOR SELECT
  USING (user_id = public.current_uid() OR public.is_admin());

CREATE POLICY service_ver_insert
  ON public.service_verification_requests FOR INSERT
  WITH CHECK (user_id = public.current_uid() OR public.is_admin());

CREATE POLICY service_ver_update
  ON public.service_verification_requests FOR UPDATE
  USING (public.is_admin() OR user_id = public.current_uid());

-- =============================================================================
-- discount codes / site settings
-- =============================================================================
CREATE POLICY discount_select_authenticated
  ON public.discount_codes FOR SELECT
  USING (active = TRUE OR public.is_admin());

CREATE POLICY discount_admin_write
  ON public.discount_codes FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY site_settings_select
  ON public.site_settings FOR SELECT
  USING (true);

CREATE POLICY site_settings_admin_write
  ON public.site_settings FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- =============================================================================
-- email campaigns / verifications
-- =============================================================================
CREATE POLICY email_campaigns_admin
  ON public.email_campaigns FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY email_verifications_own
  ON public.email_verifications FOR SELECT
  USING (user_id = public.current_uid() OR public.is_admin());

CREATE POLICY email_verifications_insert_own
  ON public.email_verifications FOR INSERT
  WITH CHECK (user_id = public.current_uid() OR public.is_admin());

CREATE POLICY email_verifications_update
  ON public.email_verifications FOR UPDATE
  USING (user_id = public.current_uid() OR public.is_admin());

-- =============================================================================
-- posts / comments
-- =============================================================================
CREATE POLICY posts_select_published
  ON public.posts FOR SELECT
  USING (status = 'published' OR author_id = public.current_uid() OR public.is_admin());

CREATE POLICY posts_insert_auth
  ON public.posts FOR INSERT
  WITH CHECK (author_id = public.current_uid());

CREATE POLICY posts_update_own
  ON public.posts FOR UPDATE
  USING (author_id = public.current_uid() OR public.is_admin());

CREATE POLICY posts_delete_own
  ON public.posts FOR DELETE
  USING (author_id = public.current_uid() OR public.is_admin());

CREATE POLICY post_comments_select
  ON public.post_comments FOR SELECT
  USING (true);

CREATE POLICY post_comments_insert
  ON public.post_comments FOR INSERT
  WITH CHECK (author_id = public.current_uid());

CREATE POLICY post_comments_update_own
  ON public.post_comments FOR UPDATE
  USING (author_id = public.current_uid() OR public.is_admin());

CREATE POLICY post_comments_delete_own
  ON public.post_comments FOR DELETE
  USING (author_id = public.current_uid() OR public.is_admin());

-- =============================================================================
-- favorites / presence
-- =============================================================================
CREATE POLICY favorites_select_own
  ON public.favorites FOR SELECT
  USING (user_id = public.current_uid() OR public.is_admin());

CREATE POLICY favorites_manage_own
  ON public.favorites FOR ALL
  USING (user_id = public.current_uid())
  WITH CHECK (user_id = public.current_uid());

CREATE POLICY presence_select_all
  ON public.user_presence FOR SELECT
  USING (true);

CREATE POLICY presence_upsert_own
  ON public.user_presence FOR INSERT
  WITH CHECK (user_id = public.current_uid());

CREATE POLICY presence_update_own
  ON public.user_presence FOR UPDATE
  USING (user_id = public.current_uid())
  WITH CHECK (user_id = public.current_uid());
