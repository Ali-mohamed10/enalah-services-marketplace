/**
 * Export Firebase Auth users (including passwordHash + salt) to data/auth/users.json
 *
 * Usage: node 01-export-auth-users.js
 * Requires: FIREBASE_SERVICE_ACCOUNT_PATH
 *
 * Does NOT delete or modify Firebase. Password hashes are written to disk —
 * protect data/auth/ and never commit it.
 */
import fs from "node:fs";
import path from "node:path";
import { getAuth, getMigrationRoot } from "./lib/firebaseAdmin.js";
import { MigrationReport, safeLog } from "./lib/report.js";

async function main() {
  const report = new MigrationReport("01-export-auth-users");
  const auth = getAuth();
  const outDir = path.join(getMigrationRoot(), "data", "auth");
  fs.mkdirSync(outDir, { recursive: true });

  const users = [];
  let pageToken;

  do {
    const result = await auth.listUsers(1000, pageToken);
    for (const u of result.users) {
      users.push({
        localId: u.uid,
        uid: u.uid,
        email: u.email || null,
        emailVerified: !!u.emailVerified,
        displayName: u.displayName || null,
        photoUrl: u.photoURL || null,
        disabled: !!u.disabled,
        createdAt: u.metadata?.creationTime || null,
        lastLoginAt: u.metadata?.lastSignInTime || null,
        // Firebase Admin exposes these when using listUsers (Identity Toolkit)
        passwordHash: u.passwordHash || null,
        salt: u.passwordSalt || null,
        providerData: (u.providerData || []).map((p) => ({
          providerId: p.providerId,
          uid: p.uid,
        })),
      });
      report.inc("listed");
      if (!u.passwordHash) report.inc("missingPasswordHash");
    }
    pageToken = result.pageToken;
  } while (pageToken);

  const outPath = path.join(outDir, "users.json");
  fs.writeFileSync(outPath, JSON.stringify(users, null, 2), "utf8");

  report.setCount("exported", users.length);
  report.setMeta("output", outPath);
  report.setMeta("note", {
    hashFormat:
      "Import script builds $fbscrypt$v=1,n=2^mem_cost,r=rounds,p=1,ss=...,sk=...$salt$hash",
    consoleParams:
      "Firebase Console → Authentication → Users → ⋮ → Password hash parameters",
  });
  report.write();
  safeLog(`Exported ${users.length} auth users to ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
