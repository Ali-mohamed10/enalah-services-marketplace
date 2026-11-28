# Migration Status & Deliverables

**Date:** 2026-10-10  
**Objective:** Full Firebase → Supabase backend migration for Enalah Marketplace

## What is done in-repo

| Deliverable | Location | Status |
|-------------|----------|--------|
| Audit + feature mapping | `docs/migration/01-AUDIT-AND-MAPPING.md` | Done |
| Password / UID strategy | `docs/migration/02-AUTH-PASSWORD-STRATEGY.md` | Done (`$fbscrypt` + UUID v5 map) |
| Cutover runbook / rollback | `docs/migration/03-RUNBOOK.md` | Done |
| Postgres schema | `supabase/migrations/20260410120000_initial_schema.sql` | Done |
| RLS policies | `supabase/migrations/20260410120100_rls_policies.sql` | Done |
| Storage buckets + policies | `supabase/migrations/20260410120200_storage.sql` | Done |
| Triggers + financial RPCs | `supabase/migrations/20260410120300_functions_triggers.sql` | Done |
| Auth/Firestore/Storage migration scripts | `scripts/migration/*` | Done (not executed against prod) |
| Env templates | `.env.example`, `scripts/migration/.env.example` | Done |
| Supabase browser client | `src/lib/supabaseClient.js` | Done |
| Auth + storage + presence | `authService`, `storageService`, `AuthContext`, `presenceService` | Done |
| Gateway: Supabase admin + financial RPCs + SEO | `paymentController`, `payout`, `notifications`, `campaigns`, `email verify`, `cron`, `sitemap`, `prerender` | Done (Dual-path fallback enabled) |
| React SPA full runtime migration | All components & pages in `src/` (0 Firebase imports outside `src/Firebase/`) | Done |
| Production Build | `npm run build` (`vite build`) | Passed (Zero errors, code 0) |
| Dependency `@supabase/supabase-js` | `package.json` | Added |

## Not claimed complete

- **Live data/file transfer (P2)** — credentials required; run `scripts/migration` and fill stats in runbook
- **Removing `firebase` npm package** — only after live data validation + production QA cutover
- **Decommissioning Firebase project** — kept active for safe zero-downtime rollback

## Remaining Firebase touchpoints

- `src/Firebase/*` (legacy backup/restore tools and fallback config)
- `scripts/migration/*` (tools to export from Firebase to Supabase)
- Dual-path safe fallback blocks in gateway (conditioned on `!USE_SUPABASE`)

## Actual migration statistics

| Metric | Result |
|--------|--------|
| Auth users migrated | **Pending live execution** |
| Firestore docs migrated | **Pending live execution** |
| Storage objects copied | **Pending live execution** |
| Password login verified | **Pending** after `02-import-auth-users.js` |
| Production build / lint | **Verified Passed** (`npm run build` succeeded) |

## Rollback

Keep Firebase Auth/Firestore/Storage enabled. Point SPA env back to Firebase build; gateway unset `SUPABASE_*` to use Firebase password-reset path. Do not delete Firebase projects until validation + backup.
