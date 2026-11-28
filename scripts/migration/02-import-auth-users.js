/**
 * Import Firebase Auth users into Supabase Auth preserving passwords via $fbscrypt.
 *
 * Strategy:
 * - Firebase UIDs are not valid UUIDs → map to deterministic UUID v5
 * - Store mapping in data/auth/uid-map.json and profiles.firebase_uid
 * - Insert into auth.users + auth.identities via SUPABASE_DB_URL (pg)
 *
 * Fallback when hash params or passwordHash missing: create user without password
 * and flag for forced reset (does not invent passwords).
 *
 * Usage: node 02-import-auth-users.js
 */
import fs from "node:fs";
import path from "node:path";
import pg from "pg";
import { getMigrationRoot } from "./lib/firebaseAdmin.js";
import { getDbUrl } from "./lib/supabaseAdmin.js";
import { UidMapper } from "./lib/idMap.js";
import { MigrationReport, safeLog } from "./lib/report.js";

const { Client } = pg;

function buildFbscryptHash(passwordHashB64, saltB64) {
  const signerKey = process.env.FIREBASE_HASH_SIGNER_KEY;
  const saltSeparator = process.env.FIREBASE_HASH_SALT_SEPARATOR;
  const rounds = Number(process.env.FIREBASE_HASH_ROUNDS || 8);
  const memCost = Number(process.env.FIREBASE_HASH_MEM_COST || 14);

  if (!signerKey || !saltSeparator || !passwordHashB64 || !saltB64) {
    return null;
  }

  // Firebase mem_cost is log2(N); GoTrue $fbscrypt n = N = 2^mem_cost
  const n = 2 ** memCost;
  return `$fbscrypt$v=1,n=${n},r=${rounds},p=1,ss=${saltSeparator},sk=${signerKey}$${saltB64}$${passwordHashB64}`;
}

async function main() {
  const report = new MigrationReport("02-import-auth-users");
  const root = getMigrationRoot();
  const usersPath = path.join(root, "data", "auth", "users.json");
  if (!fs.existsSync(usersPath)) {
    throw new Error(`Missing ${usersPath}. Run 01-export-auth-users.js first.`);
  }

  const dbUrl = getDbUrl();
  if (!dbUrl) {
    throw new Error(
      "SUPABASE_DB_URL is required to insert $fbscrypt hashes into auth.users",
    );
  }

  const users = JSON.parse(fs.readFileSync(usersPath, "utf8"));
  const mapper = new UidMapper();
  const client = new Client({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });
  await client.connect();

  try {
    for (const u of users) {
      const firebaseUid = u.localId || u.uid;
      if (!firebaseUid || !u.email) {
        report.inc("skippedInvalid");
        continue;
      }

      const supabaseId = mapper.ensure(firebaseUid);
      const encrypted = buildFbscryptHash(u.passwordHash, u.salt);

      const existing = await client.query(
        `SELECT id FROM auth.users WHERE id = $1 OR email = $2 LIMIT 1`,
        [supabaseId, u.email],
      );
      if (existing.rowCount > 0) {
        report.inc("skippedExisting");
        continue;
      }

      if (!encrypted) {
        report.inc("needsPasswordReset");
        report.warn("User missing hash or hash params — creating without password", {
          uid: firebaseUid,
        });
      }

      try {
        await client.query("BEGIN");

        await client.query(
          `INSERT INTO auth.users (
            instance_id, id, aud, role, email, encrypted_password,
            email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
            created_at, updated_at, is_super_admin, confirmation_token,
            recovery_token, email_change_token_new, email_change
          ) VALUES (
            '00000000-0000-0000-0000-000000000000',
            $1, 'authenticated', 'authenticated', $2, $3,
            $4,
            $5::jsonb, $6::jsonb,
            NOW(), NOW(), false, '', '', '', ''
          )`,
          [
            supabaseId,
            u.email,
            encrypted || cryptoRandomBcryptPlaceholder(),
            u.emailVerified ? new Date().toISOString() : null,
            JSON.stringify({
              provider: "email",
              providers: ["email"],
              firebase_uid: firebaseUid,
            }),
            JSON.stringify({
              firebase_uid: firebaseUid,
              full_name: u.displayName || null,
            }),
          ],
        );

        await client.query(
          `INSERT INTO auth.identities (
            id, user_id, identity_data, provider, provider_id,
            last_sign_in_at, created_at, updated_at
          ) VALUES (
            $1, $1, $2::jsonb, 'email', $3, NOW(), NOW(), NOW()
          )
          ON CONFLICT DO NOTHING`,
          [
            supabaseId,
            JSON.stringify({
              sub: supabaseId,
              email: u.email,
              email_verified: !!u.emailVerified,
              firebase_uid: firebaseUid,
            }),
            u.email,
          ],
        );

        // Ensure profile row with firebase_uid mapping
        await client.query(
          `INSERT INTO public.profiles (id, firebase_uid, email, created_at, updated_at)
           VALUES ($1, $2, $3, NOW(), NOW())
           ON CONFLICT (id) DO UPDATE SET
             firebase_uid = EXCLUDED.firebase_uid,
             email = COALESCE(public.profiles.email, EXCLUDED.email)`,
          [supabaseId, firebaseUid, u.email],
        );

        await client.query("COMMIT");
        report.inc(encrypted ? "importedWithHash" : "importedNeedsReset");
      } catch (err) {
        await client.query("ROLLBACK");
        report.error("Failed to import auth user", {
          firebaseUid,
          message: err.message,
        });
      }
    }
  } finally {
    await client.end();
  }

  const mapPath = path.join(root, "data", "auth", "uid-map.json");
  fs.writeFileSync(mapPath, JSON.stringify(mapper.toJSON(), null, 2), "utf8");
  report.setMeta("uidMap", mapPath);
  report.write();
  safeLog("Auth import finished", report.counts);
}

/** Invalid bcrypt sentinel so login fails until reset — never a real password */
function cryptoRandomBcryptPlaceholder() {
  // bcrypt of random impossible value; users must use password recovery
  return "$2a$10$invalidhashforcemigrationresetxxxxxxxxxxxu";
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
