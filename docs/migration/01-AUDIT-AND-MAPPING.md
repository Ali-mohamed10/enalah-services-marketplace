# Firebase → Supabase Audit & Mapping — Enalah Marketplace

**Status:** Audit complete. Schema, RLS, storage policies, and migration scripts are in-repo. Application cutover and live data transfer require credentials + verification (not claimed complete until validated).

## Stack discovered

| Layer | Current | Target |
|-------|---------|--------|
| SPA | React + Vite + JS | Unchanged |
| Auth | Firebase Auth (email/password only) | Supabase Auth |
| DB | Cloud Firestore | Supabase Postgres |
| Files | Firebase Storage (+ legacy Base64) | Supabase Storage |
| Presence | Firebase Realtime Database `/status/{uid}` | `user_presence` + Realtime |
| Payments | Vercel `marketplace-payment-gateway-main` (PayTabs) + Firestore Admin | Same gateway + Supabase service role |
| SEO CF | `seoBotGateway`, `sitemapLiveProxy` | Keep until hosting cutover; then Edge/Vercel rewrite |

## Firebase services in use

- **Auth:** sign up/in, session, delete user; password reset + email verify via gateway (Resend), not Firebase client `sendEmailVerification`
- **Firestore:** 28 top-level collections + subcollections (messages, chunks, viewers, comments, chatMetadata, identity documents)
- **Storage:** `profile-images`, `services`, `community`, `chat`, `verification`
- **RTDB:** presence only
- **Cloud Functions:** SEO proxies only (no business logic)
- **Admin SDK:** payment gateway, sitemap/prerender, campaigns, cron reminders

## Auth notes

- Admin = Firestore `users.role === "admin"` synced from hardcoded `ADMIN_EMAILS` (no custom claims)
- Dual `emailVerified`: Auth + Firestore profile field

## Password migration

Official path supported: export Firebase scrypt hashes → import as `$fbscrypt$...` into Supabase Auth.  
Firebase UIDs are **not** UUIDs → scripts map to deterministic UUID v5 and store `profiles.firebase_uid`. See `02-AUTH-PASSWORD-STRATEGY.md`.

## Collection → table map

| Firestore | Postgres |
|-----------|----------|
| `users` | `profiles` (+ `firebase_uid`, favorites also → `favorites`) |
| `services` | `services` |
| `services/{id}/viewers` | `service_views` |
| `orders` | `orders` |
| `chats` | `chats` |
| `chats/.../messages` | `messages` (chunks → Storage URLs preferred) |
| `users/.../chatMetadata` | `chat_read_state` |
| `transactions` | `ledger_transactions` |
| `walletTransactions` | `wallet_transactions` |
| `walletBalances` | merged into `profiles.wallet_balance` |
| `notifications` / `adminNotifications` / `users/.../notifications` | `notifications` |
| `reviews` | `reviews` |
| `withdrawRequests` | `withdraw_requests` |
| `payoutLogs` | `payout_logs` |
| `contact` | `contact_messages` |
| `customerNotes` | `customer_notes` |
| `problemReports` | `problem_reports` |
| identity / service verification | `identity_verification_requests`, `identity_documents`, `service_verification_requests` |
| `discountCodes` | `discount_codes` |
| `siteSettings` | `site_settings` |
| `emailCampaigns` / `emailVerifications` | matching tables |
| `communityPosts` / `missingServices` | `posts` (`kind`) + `post_comments` |
| RTDB presence | `user_presence` |

## Financial flows (must stay server-trusted)

- Wallet recharge: PayTabs callback → credit balance (RPC `recharge_wallet`)
- Purchase: debit buyer atomically (`purchase_service_with_wallet`)
- Complete order: credit seller (`complete_order_and_credit_seller`)
- Withdraw: gateway payout + `approve_withdraw_request`

## SQL / tooling locations

- `supabase/migrations/*.sql`
- `scripts/migration/*`
- Env templates: root `.env.example`, `scripts/migration/.env.example`
