-- =============================================================================
-- Enalah Marketplace — Initial Schema (Firebase → Supabase)
-- =============================================================================
-- All primary keys are TEXT to preserve Firebase document IDs / Auth UIDs
-- (Firebase UIDs are ~28-char alphanumeric strings, not UUIDs).
-- Supabase auth.users.id (UUID) is stored as text via auth.uid()::text.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ---------------------------------------------------------------------------
-- Helper: updated_at touch function (used by triggers in later migration)
-- Defined early so tables can reference it if needed; trigger attach is later.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.set_updated_at() IS
  'BEFORE UPDATE trigger helper: sets updated_at = NOW().';

-- =============================================================================
-- profiles (maps Firestore `users`)
-- =============================================================================
CREATE TABLE public.profiles (
  id                    TEXT PRIMARY KEY,
  -- Original Firebase Auth UID when id is a deterministic UUID mapped for GoTrue
  firebase_uid          TEXT UNIQUE,
  full_name             TEXT,
  email                 TEXT,
  username              TEXT UNIQUE,
  phone_number          TEXT,
  job_title             TEXT,
  region                TEXT,
  user_type             TEXT, -- 'seller' | 'buyer'
  role                  TEXT NOT NULL DEFAULT 'user'
                        CHECK (role IN ('admin', 'user')),
  entity_type           TEXT,
  profile_image_url     TEXT,
  wallet_balance        NUMERIC(14, 2) NOT NULL DEFAULT 0,
  verification_status   TEXT DEFAULT 'not_submitted',
  verified_identity     BOOLEAN DEFAULT FALSE,
  email_verified        BOOLEAN DEFAULT FALSE,
  favorites             TEXT[] NOT NULL DEFAULT '{}',
  seller_stats          JSONB NOT NULL DEFAULT '{}'::jsonb,
  successful_purchases  INTEGER NOT NULL DEFAULT 0,
  terms_accepted        BOOLEAN DEFAULT FALSE,
  terms_accepted_at     TIMESTAMPTZ,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT profiles_username_format
    CHECK (username IS NULL OR username ~ '^[A-Za-z0-9_]+$'),
  CONSTRAINT profiles_wallet_non_negative
    CHECK (wallet_balance >= 0)
);

COMMENT ON TABLE public.profiles IS
  'User profiles; id = auth.users.id::text (or migrated Firebase UID).';
COMMENT ON COLUMN public.profiles.wallet_balance IS
  'Available wallet balance. Mutations only via SECURITY DEFINER RPCs / service role.';
COMMENT ON COLUMN public.profiles.role IS
  'Platform role. Protected from client self-update by trigger.';
COMMENT ON COLUMN public.profiles.favorites IS
  'Legacy array of favorited service IDs; prefer favorites table for new writes.';

CREATE INDEX idx_profiles_username ON public.profiles (username);
CREATE INDEX idx_profiles_email ON public.profiles (email);
CREATE INDEX idx_profiles_user_type ON public.profiles (user_type);
CREATE INDEX idx_profiles_role ON public.profiles (role);
CREATE INDEX idx_profiles_verification_status ON public.profiles (verification_status);

-- =============================================================================
-- services
-- =============================================================================
CREATE TABLE public.services (
  id                        TEXT PRIMARY KEY,
  user_id                   TEXT NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  username                  TEXT,
  title                     TEXT NOT NULL,
  description               TEXT,
  price                     TEXT,
  price_number              NUMERIC(14, 2),
  delivery_time             TEXT,
  category                  TEXT,
  categories                TEXT[] DEFAULT '{}',
  main_category             TEXT,
  features                  JSONB DEFAULT '[]'::jsonb,
  receive                   JSONB DEFAULT '[]'::jsonb,
  cover_image_url           TEXT,
  gallery_image_urls        TEXT[] DEFAULT '{}',
  verification_document_url TEXT,
  status                    TEXT DEFAULT 'draft', -- draft | pending | published | rejected | archived
  created_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at                TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.services IS
  'Marketplace service listings (Firestore `services`).';

CREATE INDEX idx_services_user_id ON public.services (user_id);
CREATE INDEX idx_services_status ON public.services (status);
CREATE INDEX idx_services_main_category ON public.services (main_category);
CREATE INDEX idx_services_category ON public.services (category);
CREATE INDEX idx_services_username ON public.services (username);
CREATE INDEX idx_services_created_at ON public.services (created_at DESC);
CREATE INDEX idx_services_categories_gin ON public.services USING GIN (categories);

-- =============================================================================
-- service_views (Firestore services/{id}/viewers)
-- =============================================================================
CREATE TABLE public.service_views (
  service_id      TEXT NOT NULL REFERENCES public.services (id) ON DELETE CASCADE,
  viewer_id       TEXT NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  view_count      INTEGER NOT NULL DEFAULT 1,
  last_viewed_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (service_id, viewer_id)
);

CREATE INDEX idx_service_views_viewer ON public.service_views (viewer_id);

-- =============================================================================
-- orders
-- =============================================================================
CREATE TABLE public.orders (
  id                            TEXT PRIMARY KEY,
  order_number                  TEXT,
  service_id                    TEXT REFERENCES public.services (id) ON DELETE SET NULL,
  service_title                 TEXT,
  buyer_id                      TEXT NOT NULL REFERENCES public.profiles (id),
  -- Nullable for wallet recharge / platform-mediated orders (legacy sellerId "PLATFORM")
  seller_id                     TEXT REFERENCES public.profiles (id),
  amount                        NUMERIC(14, 2) NOT NULL DEFAULT 0,
  tax_amount                    NUMERIC(14, 2) DEFAULT 0,
  tax_rate                      NUMERIC(8, 4) DEFAULT 0,
  total_amount                  NUMERIC(14, 2) NOT NULL DEFAULT 0,
  description                   TEXT,
  type                          TEXT, -- e.g. standard | deferred_payment
  status                        TEXT NOT NULL DEFAULT 'pending',
  payment_method                TEXT, -- wallet | card | deferred | ...
  payment_type                  TEXT,
  deferred_amount               NUMERIC(14, 2),
  deferred_payment_status       TEXT, -- pending | paid_card | paid_transfer | confirmed
  chat_id                       TEXT,
  seller_amount                 NUMERIC(14, 2),
  platform_fee                  NUMERIC(14, 2),
  successful_purchase_counted   BOOLEAN DEFAULT FALSE,
  wallet_credited               BOOLEAN DEFAULT FALSE,
  payment_reference             TEXT,
  created_at                    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at                    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at                  TIMESTAMPTZ
);

COMMENT ON TABLE public.orders IS
  'Purchase orders between buyers and sellers.';

CREATE INDEX idx_orders_buyer_id ON public.orders (buyer_id);
CREATE INDEX idx_orders_seller_id ON public.orders (seller_id);
CREATE INDEX idx_orders_status ON public.orders (status);
CREATE INDEX idx_orders_chat_id ON public.orders (chat_id);
CREATE INDEX idx_orders_service_id ON public.orders (service_id);
CREATE INDEX idx_orders_order_number ON public.orders (order_number);
CREATE INDEX idx_orders_created_at ON public.orders (created_at DESC);
CREATE INDEX idx_orders_payment_reference ON public.orders (payment_reference);

-- =============================================================================
-- chats
-- =============================================================================
CREATE TABLE public.chats (
  id                        TEXT PRIMARY KEY,
  participants              TEXT[] NOT NULL DEFAULT '{}',
  buyer_id                  TEXT REFERENCES public.profiles (id),
  seller_id                 TEXT REFERENCES public.profiles (id),
  order_id                  TEXT,
  service_id                TEXT,
  service_title             TEXT,
  amount                    NUMERIC(14, 2),
  last_message              TEXT,
  last_message_ar           TEXT,
  last_message_en           TEXT,
  last_message_sender_id    TEXT,
  last_message_read         BOOLEAN DEFAULT FALSE,
  reminder_24h_sent         BOOLEAN DEFAULT FALSE,
  reminder_48h_sent         BOOLEAN DEFAULT FALSE,
  unanswered_reminder_count INTEGER DEFAULT 0,
  created_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_updated              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.chats IS
  'Order / direct message threads. participants[] holds buyer & seller IDs.';

CREATE INDEX idx_chats_buyer_id ON public.chats (buyer_id);
CREATE INDEX idx_chats_seller_id ON public.chats (seller_id);
CREATE INDEX idx_chats_order_id ON public.chats (order_id);
CREATE INDEX idx_chats_last_updated ON public.chats (last_updated DESC);
CREATE INDEX idx_chats_participants_gin ON public.chats USING GIN (participants);

-- Soft FK: orders.chat_id → chats.id (set after both tables exist)
ALTER TABLE public.orders
  ADD CONSTRAINT orders_chat_id_fkey
  FOREIGN KEY (chat_id) REFERENCES public.chats (id) ON DELETE SET NULL;

ALTER TABLE public.chats
  ADD CONSTRAINT chats_order_id_fkey
  FOREIGN KEY (order_id) REFERENCES public.orders (id) ON DELETE SET NULL;

-- =============================================================================
-- messages
-- =============================================================================
CREATE TABLE public.messages (
  id            TEXT PRIMARY KEY,
  chat_id       TEXT NOT NULL REFERENCES public.chats (id) ON DELETE CASCADE,
  sender_id     TEXT, -- may be 'system'
  receiver_id   TEXT,
  text          TEXT,
  type          TEXT DEFAULT 'text', -- text | system | file | image | ...
  content       TEXT, -- file URL / payload
  file_name     TEXT,
  file_size     BIGINT,
  is_chunked    BOOLEAN DEFAULT FALSE,
  chunk_count   INTEGER,
  read          BOOLEAN DEFAULT FALSE,
  read_by       TEXT[] DEFAULT '{}',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_messages_chat_id ON public.messages (chat_id);
CREATE INDEX idx_messages_created_at ON public.messages (chat_id, created_at);
CREATE INDEX idx_messages_sender_id ON public.messages (sender_id);

-- =============================================================================
-- chat_read_state
-- =============================================================================
CREATE TABLE public.chat_read_state (
  user_id       TEXT NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  chat_id       TEXT NOT NULL REFERENCES public.chats (id) ON DELETE CASCADE,
  last_read_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, chat_id)
);

-- =============================================================================
-- ledger_transactions (Firestore `transactions` — order completion ledger)
-- =============================================================================
CREATE TABLE public.ledger_transactions (
  id              TEXT PRIMARY KEY,
  order_id        TEXT REFERENCES public.orders (id) ON DELETE SET NULL,
  seller_id       TEXT REFERENCES public.profiles (id),
  buyer_id        TEXT REFERENCES public.profiles (id),
  service_id      TEXT,
  amount          NUMERIC(14, 2) NOT NULL DEFAULT 0,
  seller_received NUMERIC(14, 2),
  platform_fee    NUMERIC(14, 2),
  type            TEXT, -- order_completion | ...
  status          TEXT DEFAULT 'completed',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ledger_seller_id ON public.ledger_transactions (seller_id);
CREATE INDEX idx_ledger_buyer_id ON public.ledger_transactions (buyer_id);
CREATE INDEX idx_ledger_order_id ON public.ledger_transactions (order_id);
CREATE INDEX idx_ledger_created_at ON public.ledger_transactions (created_at DESC);

-- =============================================================================
-- wallet_transactions
-- =============================================================================
CREATE TABLE public.wallet_transactions (
  id              TEXT PRIMARY KEY,
  order_id        TEXT,
  buyer_id        TEXT REFERENCES public.profiles (id),
  seller_id       TEXT REFERENCES public.profiles (id),
  amount          NUMERIC(14, 2),
  original_amount NUMERIC(14, 2),
  seller_amount   NUMERIC(14, 2),
  commission      NUMERIC(14, 2),
  type            TEXT, -- purchase | recharge | release | withdraw | refund
  status          TEXT, -- completed | released | pending | failed
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.wallet_transactions IS
  'Wallet movement history. Inserts via SECURITY DEFINER RPCs only.';

CREATE INDEX idx_wallet_tx_buyer_id ON public.wallet_transactions (buyer_id);
CREATE INDEX idx_wallet_tx_seller_id ON public.wallet_transactions (seller_id);
CREATE INDEX idx_wallet_tx_order_id ON public.wallet_transactions (order_id);
CREATE INDEX idx_wallet_tx_type ON public.wallet_transactions (type);
CREATE INDEX idx_wallet_tx_created_at ON public.wallet_transactions (created_at DESC);

-- =============================================================================
-- notifications
-- =============================================================================
CREATE TABLE public.notifications (
  id            TEXT PRIMARY KEY,
  user_id       TEXT NOT NULL, -- profile id or 'admin'
  role          TEXT, -- admin | user
  type          TEXT,
  title         TEXT,
  message       TEXT,
  read          BOOLEAN NOT NULL DEFAULT FALSE,
  read_at       TIMESTAMPTZ,
  service_id    TEXT,
  order_id      TEXT,
  withdraw_id   TEXT,
  viewer_id     TEXT,
  link          TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user_id ON public.notifications (user_id);
CREATE INDEX idx_notifications_user_unread ON public.notifications (user_id, read)
  WHERE read = FALSE;
CREATE INDEX idx_notifications_created_at ON public.notifications (created_at DESC);
CREATE INDEX idx_notifications_role ON public.notifications (role);

-- =============================================================================
-- reviews
-- =============================================================================
CREATE TABLE public.reviews (
  id          TEXT PRIMARY KEY,
  order_id    TEXT NOT NULL UNIQUE REFERENCES public.orders (id) ON DELETE CASCADE,
  seller_id   TEXT NOT NULL REFERENCES public.profiles (id),
  buyer_id    TEXT NOT NULL REFERENCES public.profiles (id),
  rating      INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment     TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_reviews_seller_id ON public.reviews (seller_id);
CREATE INDEX idx_reviews_buyer_id ON public.reviews (buyer_id);

-- =============================================================================
-- withdraw_requests
-- =============================================================================
CREATE TABLE public.withdraw_requests (
  id                TEXT PRIMARY KEY,
  user_id           TEXT REFERENCES public.profiles (id),
  seller_id         TEXT REFERENCES public.profiles (id),
  email             TEXT,
  amount            NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  seller_bank_info  JSONB DEFAULT '{}'::jsonb,
  status            TEXT NOT NULL DEFAULT 'pending',
  -- pending | approved | rejected | failed | processing
  withdraw_id       TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  approved_at       TIMESTAMPTZ
);

CREATE INDEX idx_withdraw_seller_id ON public.withdraw_requests (seller_id);
CREATE INDEX idx_withdraw_user_id ON public.withdraw_requests (user_id);
CREATE INDEX idx_withdraw_status ON public.withdraw_requests (status);
CREATE UNIQUE INDEX idx_withdraw_withdraw_id
  ON public.withdraw_requests (withdraw_id)
  WHERE withdraw_id IS NOT NULL;

-- =============================================================================
-- payout_logs
-- =============================================================================
CREATE TABLE public.payout_logs (
  id          TEXT PRIMARY KEY,
  payload     JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.payout_logs IS
  'Audit log for PayTabs payout / withdrawal operations.';

CREATE INDEX idx_payout_logs_created_at ON public.payout_logs (created_at DESC);

-- =============================================================================
-- contact_messages (Firestore `contact`)
-- =============================================================================
CREATE TABLE public.contact_messages (
  id          TEXT PRIMARY KEY,
  full_name   TEXT,
  email       TEXT,
  message     TEXT NOT NULL,
  status      TEXT DEFAULT 'pending',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_contact_messages_status ON public.contact_messages (status);
CREATE INDEX idx_contact_messages_created_at ON public.contact_messages (created_at DESC);

-- =============================================================================
-- customer_notes (complaints / suggestions)
-- =============================================================================
CREATE TABLE public.customer_notes (
  id          TEXT PRIMARY KEY,
  full_name   TEXT,
  email       TEXT,
  message     TEXT NOT NULL,
  type        TEXT, -- complaint | suggestion
  status      TEXT DEFAULT 'pending',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_customer_notes_type ON public.customer_notes (type);
CREATE INDEX idx_customer_notes_status ON public.customer_notes (status);

-- =============================================================================
-- problem_reports
-- =============================================================================
CREATE TABLE public.problem_reports (
  id          TEXT PRIMARY KEY,
  order_id    TEXT REFERENCES public.orders (id) ON DELETE SET NULL,
  service_id  TEXT,
  seller_id   TEXT REFERENCES public.profiles (id),
  buyer_id    TEXT REFERENCES public.profiles (id),
  message     TEXT,
  status      TEXT DEFAULT 'pending',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

CREATE INDEX idx_problem_reports_order_id ON public.problem_reports (order_id);
CREATE INDEX idx_problem_reports_status ON public.problem_reports (status);
CREATE INDEX idx_problem_reports_seller_id ON public.problem_reports (seller_id);

-- =============================================================================
-- identity_verification_requests + identity_documents
-- =============================================================================
CREATE TABLE public.identity_verification_requests (
  id                  TEXT PRIMARY KEY,
  user_id             TEXT NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  user_email          TEXT,
  full_name           TEXT,
  verification_data   JSONB DEFAULT '{}'::jsonb,
  status              TEXT NOT NULL DEFAULT 'pending',
  -- pending | approved | rejected
  reviewer_note       TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at         TIMESTAMPTZ
);

CREATE INDEX idx_identity_req_user_id ON public.identity_verification_requests (user_id);
CREATE INDEX idx_identity_req_status ON public.identity_verification_requests (status);

CREATE TABLE public.identity_documents (
  id              TEXT PRIMARY KEY,
  request_id      TEXT NOT NULL
                  REFERENCES public.identity_verification_requests (id) ON DELETE CASCADE,
  document_url    TEXT,
  document_type   TEXT,
  uploaded_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_identity_docs_request_id ON public.identity_documents (request_id);

-- =============================================================================
-- service_verification_requests
-- =============================================================================
CREATE TABLE public.service_verification_requests (
  id                          TEXT PRIMARY KEY,
  service_id                  TEXT REFERENCES public.services (id) ON DELETE CASCADE,
  user_id                     TEXT REFERENCES public.profiles (id),
  user_email                  TEXT,
  full_name                   TEXT,
  service_title               TEXT,
  verification_document_url   TEXT,
  status                      TEXT NOT NULL DEFAULT 'pending',
  reviewer_note               TEXT,
  created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at                 TIMESTAMPTZ
);

CREATE INDEX idx_service_ver_req_service_id ON public.service_verification_requests (service_id);
CREATE INDEX idx_service_ver_req_user_id ON public.service_verification_requests (user_id);
CREATE INDEX idx_service_ver_req_status ON public.service_verification_requests (status);

-- =============================================================================
-- discount_codes
-- =============================================================================
CREATE TABLE public.discount_codes (
  id              TEXT PRIMARY KEY,
  code            TEXT NOT NULL UNIQUE,
  percent_off     NUMERIC(8, 2),
  amount_off      NUMERIC(14, 2),
  active          BOOLEAN NOT NULL DEFAULT TRUE,
  max_uses        INTEGER,
  used_count      INTEGER NOT NULL DEFAULT 0,
  expires_at      TIMESTAMPTZ,
  metadata        JSONB DEFAULT '{}'::jsonb,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_discount_codes_active ON public.discount_codes (active);

-- =============================================================================
-- site_settings
-- =============================================================================
CREATE TABLE public.site_settings (
  key         TEXT PRIMARY KEY,
  value       JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.site_settings IS
  'Key/value site config (promo banner, platform settings, commission, etc.).';

-- =============================================================================
-- email_campaigns
-- =============================================================================
CREATE TABLE public.email_campaigns (
  id            TEXT PRIMARY KEY,
  subject       TEXT,
  body_html     TEXT,
  audience      TEXT, -- all | sellers | buyers | ...
  status        TEXT DEFAULT 'draft',
  sent_count    INTEGER DEFAULT 0,
  metadata      JSONB DEFAULT '{}'::jsonb,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sent_at       TIMESTAMPTZ
);

CREATE INDEX idx_email_campaigns_created_at ON public.email_campaigns (created_at DESC);

-- =============================================================================
-- email_verifications
-- =============================================================================
CREATE TABLE public.email_verifications (
  id            TEXT PRIMARY KEY,
  user_id       TEXT REFERENCES public.profiles (id) ON DELETE CASCADE,
  email         TEXT NOT NULL,
  token         TEXT,
  verified      BOOLEAN DEFAULT FALSE,
  expires_at    TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  verified_at   TIMESTAMPTZ
);

CREATE INDEX idx_email_verifications_user_id ON public.email_verifications (user_id);
CREATE INDEX idx_email_verifications_token ON public.email_verifications (token);

-- =============================================================================
-- posts (community + missing_service) + post_comments
-- =============================================================================
CREATE TABLE public.posts (
  id            TEXT PRIMARY KEY,
  kind          TEXT NOT NULL CHECK (kind IN ('community', 'missing_service')),
  author_id     TEXT REFERENCES public.profiles (id) ON DELETE SET NULL,
  title         TEXT,
  body          TEXT,
  image_urls    TEXT[] DEFAULT '{}',
  status        TEXT DEFAULT 'published',
  metadata      JSONB DEFAULT '{}'::jsonb,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.posts IS
  'Unified posts for community feed and missing-service requests (kind discriminator).';

CREATE INDEX idx_posts_kind ON public.posts (kind);
CREATE INDEX idx_posts_author_id ON public.posts (author_id);
CREATE INDEX idx_posts_created_at ON public.posts (created_at DESC);
CREATE INDEX idx_posts_status ON public.posts (status);

CREATE TABLE public.post_comments (
  id          TEXT PRIMARY KEY,
  post_id     TEXT NOT NULL REFERENCES public.posts (id) ON DELETE CASCADE,
  author_id   TEXT REFERENCES public.profiles (id) ON DELETE SET NULL,
  body        TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_post_comments_post_id ON public.post_comments (post_id);
CREATE INDEX idx_post_comments_author_id ON public.post_comments (author_id);

-- =============================================================================
-- favorites (normalized; complements profiles.favorites[])
-- =============================================================================
CREATE TABLE public.favorites (
  user_id     TEXT NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  service_id  TEXT NOT NULL REFERENCES public.services (id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, service_id)
);

CREATE UNIQUE INDEX idx_favorites_user_service ON public.favorites (user_id, service_id);
CREATE INDEX idx_favorites_service_id ON public.favorites (service_id);

-- =============================================================================
-- user_presence
-- =============================================================================
CREATE TABLE public.user_presence (
  user_id       TEXT PRIMARY KEY REFERENCES public.profiles (id) ON DELETE CASCADE,
  state         TEXT NOT NULL DEFAULT 'offline', -- online | offline | away
  last_changed  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_user_presence_state ON public.user_presence (state);

-- =============================================================================
-- Admin helper view (optional convenience)
-- =============================================================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()::text
      AND p.role = 'admin'
  );
$$;

COMMENT ON FUNCTION public.is_admin() IS
  'Returns true when the current JWT user has profiles.role = admin.';
