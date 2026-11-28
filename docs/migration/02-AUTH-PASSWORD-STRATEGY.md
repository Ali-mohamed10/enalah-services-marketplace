# Authentication & Password Migration Strategy

## Official compatibility

Supabase Auth (GoTrue) supports Firebase’s modified scrypt via the `$fbscrypt` password format ([docs](https://supabase.com/docs/guides/platform/migrating-to-supabase/firebase-auth), [PR #1768](https://github.com/supabase/auth/pull/1768)):

```text
$fbscrypt$v=1,n=<N>,r=<rounds>,p=1,ss=<salt_separator>,sk=<signer_key>$<salt>$<hash>
```

Where `N = 2^mem_cost` from Firebase Console → Authentication → Users → ⋮ → **Password hash parameters**.

## What we preserve

| Item | Approach |
|------|----------|
| Passwords | Import `passwordHash` + `salt` as `$fbscrypt` when params + hashes available |
| Email | Copied; `email_confirmed_at` set when Firebase `emailVerified` was true |
| Identity continuity | Deterministic UUID v5 from Firebase UID; `profiles.firebase_uid` stores original |
| Relationships | Import remaps all user FKs via `data/auth/uid-map.json` |

## Why UID remap?

Firebase UIDs are ~28-char alphanumeric strings. Supabase `auth.users.id` is UUID. We cannot insert raw Firebase UIDs. Mapping is stable across re-runs (`uuidv5("firebase:" + uid, DNS_NAMESPACE)`).

## Steps (operator)

1. Copy hash params into `scripts/migration/.env` (`FIREBASE_HASH_*`).
2. `npm run export:auth` → `data/auth/users.json` (**do not commit**; contains hashes).
3. Apply SQL migrations to the Supabase project.
4. `npm run import:auth` with `SUPABASE_DB_URL` + service role.
5. Test login with 2–3 known accounts (original passwords).
6. If `missingPasswordHash` / `needsPasswordReset` counts &gt; 0: send Supabase/Resend recovery emails for those users only.

## Fallback (if hash import fails verification)

Do **not** collect old passwords in a custom form. Do **not** store plaintext.

1. Keep accounts + remapped data.
2. Force verified email recovery (`resetPasswordForEmail` or existing Resend flow updated to Supabase Admin).
3. Document affected count from migration report.

## Dual-run safety

Do not disable Firebase Auth until:

- Sample logins succeed with `$fbscrypt`
- Password reset + email verify work on Supabase
- Gateway no longer calls `admin.auth().generatePasswordResetLink` (Firebase)

## Verified limitations (document honestly)

- Live import not executed in this repo session (no production credentials assumed).
- Admin `listUsers` must return `passwordHash`/`passwordSalt` (Firebase project permission).
- After first successful bcrypt login, GoTrue may rehash; that is expected.
- Secondary Firebase app used for admin-created users must become Supabase Admin `createUser` on the gateway.
