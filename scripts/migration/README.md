# Data / Auth / Storage Migration Scripts

Repeatable, non-destructive copy from Firebase → Supabase.

## Setup

```bash
cd scripts/migration
cp .env.example .env
# fill credentials + Firebase hash params
npm install
```

Place Firebase service account JSON at the path in `.env` (gitignored).

## Order

```bash
npm run export:auth
npm run export:firestore
# Apply supabase/migrations/*.sql in the Dashboard or CLI first
npm run import:auth
npm run import:firestore
npm run migrate:storage
npm run validate
```

Reports land in `scripts/migration/reports/` (PII masked).  
Raw exports in `data/` are gitignored — they contain password hashes.

## Safety

- Scripts do **not** delete Firebase Auth, Firestore, or Storage.
- Upserts are idempotent by primary key / UID map.
- Do not commit `.env`, `serviceAccountKey.json`, or `data/`.
