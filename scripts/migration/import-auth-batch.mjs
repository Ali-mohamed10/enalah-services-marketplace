import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { UidMapper } from "./lib/idMap.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = __dirname;

const signerKey = "YJEnwwyg3oPBIqkypl/bgjukwau0Xj6ELwcrnGbjvajnnadvxRUTqYbU6NVDBYaALI9YaXG8GeSVWaDnOvs/wg==";
const saltSeparator = "Bw==";
const rounds = 8;
const memCost = 14;

function toStandardBase64(str) {
  if (!str) return str;
  let b64 = str.replace(/-/g, "+").replace(/_/g, "/");
  while (b64.length % 4 !== 0) {
    b64 += "=";
  }
  return b64;
}

function buildFbscryptHash(passwordHashB64, saltB64) {
  if (!signerKey || !saltSeparator || !passwordHashB64 || !saltB64) {
    return null;
  }
  const cleanSalt = toStandardBase64(saltB64);
  const cleanHash = toStandardBase64(passwordHashB64);
  return `$fbscrypt$v=1,n=${memCost},r=${rounds},p=1,ss=${saltSeparator},sk=${signerKey}$${cleanSalt}$${cleanHash}`;
}

function escapeSql(str) {
  if (str == null) return "NULL";
  return `'${String(str).replace(/'/g, "''")}'`;
}

const usersPath = path.join(root, "data", "auth", "users.json");
const users = JSON.parse(fs.readFileSync(usersPath, "utf8"));
const mapper = new UidMapper();

const outDir = path.join(root, "data", "auth", "batches");
fs.mkdirSync(outDir, { recursive: true });

const BATCH_SIZE = 15;
const batches = [];
let currentStatements = [];

for (let i = 0; i < users.length; i++) {
  const u = users[i];
  const firebaseUid = u.localId || u.uid;
  if (!firebaseUid || !u.email) continue;

  const supabaseId = mapper.ensure(firebaseUid);
  const encrypted = buildFbscryptHash(u.passwordHash, u.salt);
  if (!encrypted) {
    console.warn(`User ${firebaseUid} (${u.email}) missing password hash!`);
    continue;
  }

  const email = u.email.trim().toLowerCase();
  const displayName = u.displayName || "";
  const createdAt = u.createdAt ? new Date(u.createdAt).toISOString() : new Date().toISOString();
  const lastLoginAt = u.lastLoginAt ? new Date(u.lastLoginAt).toISOString() : null;
  const confirmedAt = u.emailVerified ? createdAt : null;

  const appMeta = JSON.stringify({
    provider: "email",
    providers: ["email"],
    firebase_uid: firebaseUid,
  });

  const userMeta = JSON.stringify({
    firebase_uid: firebaseUid,
    full_name: displayName,
  });

  const identityData = JSON.stringify({
    sub: supabaseId,
    email: email,
    email_verified: !!u.emailVerified,
    firebase_uid: firebaseUid,
  });

  const userSql = `
  INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at, is_super_admin, confirmation_token,
    recovery_token, email_change_token_new, email_change,
    last_sign_in_at
  ) VALUES (
    '00000000-0000-0000-0000-000000000000',
    '${supabaseId}'::uuid, 'authenticated', 'authenticated', ${escapeSql(email)}, ${escapeSql(encrypted)},
    ${confirmedAt ? escapeSql(confirmedAt) + '::timestamptz' : 'NULL'},
    ${escapeSql(appMeta)}::jsonb, ${escapeSql(userMeta)}::jsonb,
    ${escapeSql(createdAt)}::timestamptz, NOW(), false, '', '', '', '',
    ${lastLoginAt ? escapeSql(lastLoginAt) + '::timestamptz' : 'NULL'}
  ) ON CONFLICT (id) DO UPDATE SET
    encrypted_password = EXCLUDED.encrypted_password,
    email = EXCLUDED.email,
    raw_app_meta_data = EXCLUDED.raw_app_meta_data,
    raw_user_meta_data = EXCLUDED.raw_user_meta_data;

  INSERT INTO auth.identities (
    id, user_id, identity_data, provider, provider_id,
    last_sign_in_at, created_at, updated_at
  ) VALUES (
    '${supabaseId}'::uuid, '${supabaseId}'::uuid,
    ${escapeSql(identityData)}::jsonb,
    'email', '${supabaseId}',
    ${lastLoginAt ? escapeSql(lastLoginAt) + '::timestamptz' : 'NOW()'},
    ${escapeSql(createdAt)}::timestamptz, NOW()
  ) ON CONFLICT (id) DO UPDATE SET
    identity_data = EXCLUDED.identity_data;

  UPDATE public.profiles
  SET firebase_uid = ${escapeSql(firebaseUid)}
  WHERE id = '${supabaseId}';
  `;

  currentStatements.push(userSql);

  if (currentStatements.length >= BATCH_SIZE || i === users.length - 1) {
    const batchSql = `DO $$\nBEGIN\n${currentStatements.join("\n")}\nEND $$;`;
    const batchIndex = batches.length + 1;
    const batchPath = path.join(outDir, `batch_${batchIndex}.sql`);
    fs.writeFileSync(batchPath, batchSql, "utf8");
    batches.push(batchPath);
    currentStatements = [];
  }
}

// Save UID Map
const mapPath = path.join(root, "data", "auth", "uid-map.json");
fs.writeFileSync(mapPath, JSON.stringify(mapper.toJSON(), null, 2), "utf8");

console.log(`Generated ${batches.length} batches for ${users.length} users.`);
console.log(`Saved UID Map to ${mapPath} (${Object.keys(mapper.toJSON()).length} entries).`);
