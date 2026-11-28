import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { getStorageBucket } from "./lib/firebaseAdmin.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, ".env") });
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const SUPABASE_URL = process.env.SUPABASE_URL || "https://tucgqsmcdavujexjbwcg.supabase.co";
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_SERVICE_ROLE_KEY) {
  console.error("Missing SUPABASE_SERVICE_ROLE_KEY!");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const SIGNED_URL_DURATION = 60 * 60 * 24 * 365 * 5; // 5 years

function getPublicUrl(bucket, objectPath) {
  const clean = String(objectPath).replace(/^\//, "");
  return `${SUPABASE_URL.replace(/\/$/, "")}/storage/v1/object/public/${bucket}/${clean}`;
}

async function getOrMakeSignedUrl(bucket, objectPath) {
  const clean = String(objectPath).replace(/^\//, "");
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(clean, SIGNED_URL_DURATION);
  if (error) throw error;
  return data.signedUrl;
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function downloadFirebaseBufferWithRetry(file, retries = 3) {
  for (let i = 1; i <= retries; i++) {
    try {
      const [buf] = await file.download();
      return buf;
    } catch (err) {
      if (i === retries) throw err;
      console.warn(`[Retry ${i}/${retries}] Firebase download error: ${err.message}`);
      await sleep(1000 * i);
    }
  }
}

async function uploadToSupabaseWithRetry(bucket, objectPath, buffer, contentType, retries = 3) {
  for (let i = 1; i <= retries; i++) {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .upload(objectPath, buffer, {
          contentType: contentType || "application/octet-stream",
          upsert: true,
          cacheControl: "31536000",
        });
      if (error) throw error;
      return data;
    } catch (err) {
      if (i === retries) throw err;
      console.warn(`[Retry ${i}/${retries}] Supabase upload error: ${err.message}`);
      await sleep(1000 * i);
    }
  }
}

async function checkObjectExistsInSupabase(bucket, objectPath) {
  const dir = objectPath.includes("/")
    ? objectPath.slice(0, objectPath.lastIndexOf("/"))
    : "";
  const fileName = objectPath.includes("/")
    ? objectPath.slice(objectPath.lastIndexOf("/") + 1)
    : objectPath;
  const { data, error } = await supabase.storage.from(bucket).list(dir, {
    search: fileName,
    limit: 100,
  });
  if (error) return false;
  return (data || []).some((f) => f.name === fileName);
}

async function main() {
  console.log("===============================================================");
  console.log("  COMPLETE FIREBASE TO SUPABASE STORAGE MIGRATION & REPAIR     ");
  console.log("===============================================================\n");

  const startTime = Date.now();
  const fbBucket = getStorageBucket();
  const [allFbFiles] = await fbBucket.getFiles();

  console.log(`Discovered ${allFbFiles.length} objects in Firebase Storage.`);

  // Load database tables
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, firebase_uid, profile_image_url");

  const profileByFbUid = new Map();
  const profileById = new Map();
  for (const p of profiles || []) {
    if (p.firebase_uid) profileByFbUid.set(p.firebase_uid, p);
    if (p.id) profileById.set(p.id, p);
  }

  const { data: services } = await supabase
    .from("services")
    .select("id, title, verification_document_url");

  const serviceById = new Map();
  for (const s of services || []) {
    serviceById.set(s.id, s);
  }

  const { data: messages } = await supabase
    .from("messages")
    .select("id, chat_id, content")
    .not("content", "is", null);

  const { data: verifReqs } = await supabase
    .from("identity_verification_requests")
    .select("id, user_id, verification_data")
    .not("verification_data", "is", null);

  const stats = {
    discovered: allFbFiles.length,
    byCategory: {},
    migrated: 0,
    alreadyPresent: 0,
    skipped: 0,
    failed: 0,
    dbRecordsUpdated: {
      profiles: 0,
      services: 0,
      messages: 0,
      identityVerificationRequests: 0,
      identityDocuments: 0,
    },
    verifiedSuccess: 0,
    verifiedFailed: 0,
    failures: [],
  };

  // Group files by prefix
  const filesByPrefix = {
    "profile-images": [],
    services: [],
    verification: [],
    chat: [],
    backups: [],
    other: [],
  };

  for (const f of allFbFiles) {
    const prefix = f.name.split("/")[0];
    if (filesByPrefix[prefix]) {
      filesByPrefix[prefix].push(f);
    } else {
      filesByPrefix.other.push(f);
    }
  }

  // -------------------------------------------------------------
  // 1. MIGRATE PROFILE-IMAGES
  // -------------------------------------------------------------
  console.log(`\n[1/4] Migrating profile-images (${filesByPrefix["profile-images"].length} files)...`);
  for (const f of filesByPrefix["profile-images"]) {
    // path format: profile-images/<uid>/avatar.webp
    const parts = f.name.split("/");
    const uidInPath = parts[1];
    const fileName = parts.slice(2).join("/") || "avatar.webp";

    const profile = profileByFbUid.get(uidInPath) || profileById.get(uidInPath);
    const targetUserId = profile ? profile.id : uidInPath;
    const targetPath = `${targetUserId}/${fileName}`;
    const legacyPath = `${uidInPath}/${fileName}`;

    try {
      const buf = await downloadFirebaseBufferWithRetry(f);
      const contentType = f.metadata?.contentType || "image/webp";

      // Upload under profile.id (matches Supabase auth.uid() RLS policy)
      await uploadToSupabaseWithRetry("profile-images", targetPath, buf, contentType);

      // If uidInPath differs from profile.id, also upload to uidInPath as alias
      if (targetUserId !== uidInPath) {
        await uploadToSupabaseWithRetry("profile-images", legacyPath, buf, contentType);
      }

      stats.migrated++;

      // Update database profile if profile found
      if (profile) {
        const publicUrl = getPublicUrl("profile-images", targetPath);
        const { error: updErr } = await supabase
          .from("profiles")
          .update({ profile_image_url: publicUrl })
          .eq("id", profile.id);
        if (updErr) {
          console.error(`Failed to update profile ${profile.id}:`, updErr.message);
        } else {
          stats.dbRecordsUpdated.profiles++;
        }
      }
      process.stdout.write(".");
    } catch (err) {
      stats.failed++;
      stats.failures.push({ file: f.name, error: err.message });
      console.error(`\nFailed profile-image ${f.name}:`, err.message);
    }
  }
  console.log(`\nProfile-images completed.`);

  // -------------------------------------------------------------
  // 2. MIGRATE SERVICES FILES (verification docs and missing covers)
  // -------------------------------------------------------------
  console.log(`\n[2/4] Migrating services files (${filesByPrefix.services.length} files)...`);
  for (const f of filesByPrefix.services) {
    // path: services/<serviceId>/verification.webp or cover.webp etc.
    const parts = f.name.split("/");
    const serviceId = parts[1];
    const subPath = parts.slice(2).join("/");
    const targetPath = `${serviceId}/${subPath}`;

    // If it's a verification doc or missing cover
    const isVerificationDoc = subPath.includes("verification");
    const exists = await checkObjectExistsInSupabase("services", targetPath);

    if (exists && !isVerificationDoc) {
      stats.alreadyPresent++;
      continue;
    }

    try {
      const buf = await downloadFirebaseBufferWithRetry(f);
      const contentType = f.metadata?.contentType || "image/webp";
      await uploadToSupabaseWithRetry("services", targetPath, buf, contentType);
      stats.migrated++;

      // If verification doc, update database service row
      if (isVerificationDoc && serviceById.has(serviceId)) {
        const publicUrl = getPublicUrl("services", targetPath);
        const { error: updErr } = await supabase
          .from("services")
          .update({ verification_document_url: publicUrl })
          .eq("id", serviceId);
        if (updErr) {
          console.error(`Failed to update service ${serviceId}:`, updErr.message);
        } else {
          stats.dbRecordsUpdated.services++;
        }
      }
      process.stdout.write(".");
    } catch (err) {
      stats.failed++;
      stats.failures.push({ file: f.name, error: err.message });
      console.error(`\nFailed service file ${f.name}:`, err.message);
    }
  }
  console.log(`\nServices files completed.`);

  // -------------------------------------------------------------
  // 3. MIGRATE CHAT ATTACHMENTS
  // -------------------------------------------------------------
  console.log(`\n[3/4] Migrating chat attachments (${filesByPrefix.chat.length} files)...`);
  for (const f of filesByPrefix.chat) {
    // path: chat/<chatId>/<fileName>
    const parts = f.name.split("/");
    const chatId = parts[1];
    const fileName = parts.slice(2).join("/");
    const targetPath = `${chatId}/${fileName}`;

    try {
      const buf = await downloadFirebaseBufferWithRetry(f);
      const contentType = f.metadata?.contentType || "application/octet-stream";
      await uploadToSupabaseWithRetry("chat", targetPath, buf, contentType);
      stats.migrated++;

      // Generate long-lived signed URL for private bucket
      const signedUrl = await getOrMakeSignedUrl("chat", targetPath);

      // Find any message in messages table referencing this file
      // Firebase URLs contain encoded path like `chat%2F${chatId}%2F${encodedFileName}`
      const searchFragment = encodeURIComponent(chatId);
      for (const msg of messages || []) {
        if (msg.content && msg.content.includes("firebasestorage") && msg.content.includes(searchFragment)) {
          // Check if fileName or token matches
          if (msg.content.includes(encodeURIComponent(fileName)) || (msg.chat_id === chatId && msg.content.includes(fileName.split("_")[1] || "xxx"))) {
            const { error: mUpdErr } = await supabase
              .from("messages")
              .update({ content: signedUrl })
              .eq("id", msg.id);
            if (!mUpdErr) {
              stats.dbRecordsUpdated.messages++;
            }
          }
        }
      }
      process.stdout.write(".");
    } catch (err) {
      stats.failed++;
      stats.failures.push({ file: f.name, error: err.message });
      console.error(`\nFailed chat file ${f.name}:`, err.message);
    }
  }
  console.log(`\nChat files completed.`);

  // Fallback pass on remaining messages with firebasestorage URLs
  const { data: remainingMsgFb } = await supabase
    .from("messages")
    .select("id, chat_id, content")
    .like("content", "%firebasestorage%");

  for (const msg of remainingMsgFb || []) {
    // Decode object path from Firebase URL
    const match = msg.content.match(/\/o\/([^?]+)/);
    if (match) {
      const decodedPath = decodeURIComponent(match[1]); // e.g. chat/chatId/fileName
      const cleanPath = decodedPath.replace(/^chat\//, "");
      try {
        const signedUrl = await getOrMakeSignedUrl("chat", cleanPath);
        await supabase.from("messages").update({ content: signedUrl }).eq("id", msg.id);
        stats.dbRecordsUpdated.messages++;
      } catch (err) {
        console.warn(`Could not sign remaining message ${msg.id}: ${err.message}`);
      }
    }
  }

  // -------------------------------------------------------------
  // 4. MIGRATE VERIFICATION DOCUMENTS
  // -------------------------------------------------------------
  console.log(`\n[4/4] Migrating verification documents (${filesByPrefix.verification.length} files)...`);
  for (const f of filesByPrefix.verification) {
    // path: verification/<firebaseUid>/<fileName>
    const parts = f.name.split("/");
    const uidInPath = parts[1];
    const fileName = parts.slice(2).join("/");

    const profile = profileByFbUid.get(uidInPath) || profileById.get(uidInPath);
    const targetUserId = profile ? profile.id : uidInPath;

    const legacyPath = `${uidInPath}/${fileName}`;
    const targetPath = `${targetUserId}/${fileName}`;

    try {
      const buf = await downloadFirebaseBufferWithRetry(f);
      const contentType = f.metadata?.contentType || "application/octet-stream";

      // Upload under both legacyPath and targetPath for maximum compatibility
      await uploadToSupabaseWithRetry("verification", targetPath, buf, contentType);
      if (targetUserId !== uidInPath) {
        await uploadToSupabaseWithRetry("verification", legacyPath, buf, contentType);
      }
      stats.migrated++;

      // Generate signed URL
      const signedUrl = await getOrMakeSignedUrl("verification", targetPath);

      // Find identity verification requests that reference this file
      for (const req of verifReqs || []) {
        const vd = req.verification_data || {};
        const url1 = vd.documentUrl;
        const url2 = vd.documentBase64;
        const mentionsFile = (url1 && url1.includes(fileName)) || (url2 && url2.includes(fileName));
        const mentionsUid = (url1 && url1.includes(uidInPath)) || (url2 && url2.includes(uidInPath));

        if (mentionsFile || (mentionsUid && (url1?.includes("firebasestorage") || url2?.includes("firebasestorage")))) {
          const updatedVd = {
            ...vd,
            documentUrl: signedUrl,
            documentBase64: signedUrl,
          };
          const { error: vUpdErr } = await supabase
            .from("identity_verification_requests")
            .update({ verification_data: updatedVd })
            .eq("id", req.id);
          if (!vUpdErr) {
            stats.dbRecordsUpdated.identityVerificationRequests++;
          }

          // Also update identity_documents table if a row exists
          await supabase
            .from("identity_documents")
            .update({ document_url: signedUrl })
            .eq("request_id", req.id);
          stats.dbRecordsUpdated.identityDocuments++;
        }
      }
      process.stdout.write(".");
    } catch (err) {
      stats.failed++;
      stats.failures.push({ file: f.name, error: err.message });
      console.error(`\nFailed verification file ${f.name}:`, err.message);
    }
  }
  console.log(`\nVerification documents completed.`);

  // Fallback pass on remaining identity_verification_requests with firebasestorage URLs
  const { data: remainingReqs } = await supabase
    .from("identity_verification_requests")
    .select("id, user_id, verification_data")
    .not("verification_data", "is", null);

  for (const r of remainingReqs || []) {
    const vd = r.verification_data || {};
    const url = vd.documentUrl || vd.documentBase64;
    if (url && typeof url === "string" && url.includes("firebasestorage")) {
      const match = url.match(/\/o\/([^?]+)/);
      if (match) {
        const decodedPath = decodeURIComponent(match[1]);
        const cleanPath = decodedPath.replace(/^verification\//, "");
        try {
          const signedUrl = await getOrMakeSignedUrl("verification", cleanPath);
          await supabase
            .from("identity_verification_requests")
            .update({
              verification_data: {
                ...vd,
                documentUrl: signedUrl,
                documentBase64: signedUrl,
              },
            })
            .eq("id", r.id);
          stats.dbRecordsUpdated.identityVerificationRequests++;
        } catch (err) {
          console.warn(`Could not sign remaining verification request ${r.id}: ${err.message}`);
        }
      }
    }
  }

  // -------------------------------------------------------------
  // 5. VALIDATION & INTEGRITY TESTING
  // -------------------------------------------------------------
  console.log("\n[5/5] Running verification and integrity checks...");

  // Check remaining Firebase URLs in database
  const { count: remProfiles } = await supabase
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .like("profile_image_url", "%firebasestorage%");

  const { count: remServices } = await supabase
    .from("services")
    .select("id", { count: "exact", head: true })
    .like("verification_document_url", "%firebasestorage%");

  const { count: remMessages } = await supabase
    .from("messages")
    .select("id", { count: "exact", head: true })
    .like("content", "%firebasestorage%");

  console.log("\nRemaining database records with Firebase URLs:");
  console.log(`  profiles.profile_image_url: ${remProfiles ?? 0}`);
  console.log(`  services.verification_document_url: ${remServices ?? 0}`);
  console.log(`  messages.content: ${remMessages ?? 0}`);

  // Test retrieval of sample public and signed URLs
  const sampleProfile = (
    await supabase.from("profiles").select("profile_image_url").not("profile_image_url", "is", null).limit(1)
  ).data?.[0]?.profile_image_url;

  if (sampleProfile) {
    try {
      const res = await fetch(sampleProfile, { method: "HEAD" });
      if (res.ok) {
        console.log(`✓ Sample public profile image verified (HTTP ${res.status}): ${sampleProfile.slice(0, 70)}...`);
        stats.verifiedSuccess++;
      } else {
        console.warn(`✗ Sample public profile image returned HTTP ${res.status}`);
        stats.verifiedFailed++;
      }
    } catch (e) {
      console.warn("Sample head check error:", e.message);
    }
  }

  const durationSec = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log("\n===============================================================");
  console.log(` MIGRATION COMPLETE in ${durationSec}s`);
  console.log("===============================================================");
  console.log(`Discovered:        ${stats.discovered}`);
  console.log(`Migrated:          ${stats.migrated}`);
  console.log(`Already Present:   ${stats.alreadyPresent}`);
  console.log(`Failed:            ${stats.failed}`);
  console.log(`DB Updated:        `, stats.dbRecordsUpdated);
  console.log("===============================================================");

  const reportFile = path.join(__dirname, "reports/05-migrate-storage-complete-report.json");
  fs.mkdirSync(path.dirname(reportFile), { recursive: true });
  fs.writeFileSync(reportFile, JSON.stringify({ stats, durationSec, timestamp: new Date().toISOString() }, null, 2), "utf8");
  console.log(`Full report saved to: ${reportFile}`);
}

main().catch(console.error);
