# Cutover Runbook — Firebase → Supabase

## Prerequisites

1. Create Supabase project; note URL, anon/publishable key, service role, DB password.
2. Run SQL in order under `supabase/migrations/`.
3. Configure Auth URL allow-list (site URL, reset/confirm redirects).
4. Configure email (Supabase SMTP or keep Resend via gateway).
5. Fill `scripts/migration/.env` and root `.env` (see `.env.example`).

## Staged execution

| Stage | Action | Verify |
|-------|--------|--------|
| 0 | Audit (done in docs) | Mapping matches prod features |
| 1 | Apply SQL + storage buckets | Tables + RLS exist |
| 2 | Export Auth + Firestore + list Storage | Report counts |
| 3 | Import Auth (`$fbscrypt`) | Test logins |
| 4 | Import Firestore + remap UIDs | `06-validate.js` |
| 5 | Copy Storage objects | Spot-check public/private files |
| 6 | Deploy SPA with Supabase env | Auth, CRUD, realtime |
| 7 | Point gateway to Supabase service role | PayTabs, payout, emails |
| 8 | Dual-run / traffic shift | Monitor errors |
| 9 | Keep Firebase read-only backup | Do not delete yet |

## Frontend env

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```

Never put service role or DB password in `VITE_*`.

## Gateway env (server only)

```env
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
# Remove Firebase Admin once verified
```

## Rollback

1. Point DNS / hosting SPA build back to Firebase-configured release.
2. Gateway: restore `firestore.js` Admin SDK env.
3. Do not delete Supabase project until decision is final — data copy is additive.

## Manual Supabase Dashboard checklist

- [ ] Auth → Providers → Email enabled
- [ ] Password requirements match product policy
- [ ] Redirect URLs for reset / verify
- [ ] Storage buckets created (migration SQL)
- [ ] Realtime enabled for `messages`, `chats`, `notifications`, `orders`, `user_presence`
- [ ] Secrets for Edge Functions if added later

## Migration stats

Fill after a real run:

| Metric | Value |
|--------|-------|
| Auth exported | |
| Auth imported with hash | |
| Auth needs reset | |
| Firestore docs by collection | see `scripts/migration/reports/` |
| Storage objects copied | |
| Validation mismatches | |

**This session:** tooling + schema only; production transfer not executed.
