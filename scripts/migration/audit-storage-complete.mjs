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

async function main() {
  console.log("=================================================");
  console.log("   COMPLETE STORAGE AUDIT: FIREBASE & SUPABASE   ");
  console.log("=================================================\n");

  // 1. Inspect Firebase Storage Bucket
  console.log(">>> [1/4] Listing Firebase Storage files...");
  let fbFiles = [];
  try {
    const bucket = getStorageBucket();
    const [files] = await bucket.getFiles();
    fbFiles = files;
    console.log(`Found ${fbFiles.length} objects in Firebase Storage.`);
  } catch (err) {
    console.error("Error reading Firebase Storage:", err.message);
  }

  const fbByPrefix = {};
  for (const f of fbFiles) {
    const parts = f.name.split("/");
    const prefix = parts[0] || "root";
    fbByPrefix[prefix] = (fbByPrefix[prefix] || 0) + 1;
  }
  console.log("Firebase Objects breakdown by prefix/folder:");
  console.table(fbByPrefix);

  // 2. Inspect Supabase Storage Buckets
  console.log("\n>>> [2/4] Listing Supabase Storage files...");
  const { data: buckets, error: bError } = await supabase.storage.listBuckets();
  if (bError) {
    console.error("Error listing Supabase buckets:", bError.message);
  } else {
    console.log(`Supabase buckets (${buckets.length}):`, buckets.map((b) => `${b.id} (public=${b.public})`));
  }

  // Query storage.objects via RPC or list each bucket recursively
  const sbObjectsByBucket = {};
  for (const b of buckets || []) {
    const { data: objects, error: oError } = await supabase
      .from("objects")
      .select("name, id, metadata, created_at")
      .eq("bucket_id", b.id);
    
    // Fallback using storage API if direct table query is restricted
    if (oError) {
      // Use list recursive or top level
      const { data: listData, error: lError } = await supabase.storage.from(b.id).list("", { limit: 1000 });
      sbObjectsByBucket[b.id] = listData ? listData.length : 0;
    } else {
      sbObjectsByBucket[b.id] = objects ? objects.length : 0;
    }
  }
  console.log("Supabase Objects breakdown by bucket (from API/table):");
  console.table(sbObjectsByBucket);

  // 3. Inspect Database Tables for Storage URLs
  console.log("\n>>> [3/4] Auditing Database references...");

  // Profiles
  const { data: profiles, error: pErr } = await supabase
    .from("profiles")
    .select("id, profile_image_url");
  
  let profileFbCount = 0;
  let profileSbCount = 0;
  let profileBase64Count = 0;
  let profileNullCount = 0;
  let profileOtherCount = 0;

  for (const p of profiles || []) {
    const url = p.profile_image_url;
    if (!url) profileNullCount++;
    else if (url.startsWith("data:")) profileBase64Count++;
    else if (url.includes("firebasestorage")) profileFbCount++;
    else if (url.includes("supabase.co")) profileSbCount++;
    else profileOtherCount++;
  }
  console.log(`Profiles (Total ${profiles?.length || 0}):`, {
    nullOrEmpty: profileNullCount,
    firebaseStorage: profileFbCount,
    supabaseStorage: profileSbCount,
    base64: profileBase64Count,
    other: profileOtherCount,
  });

  // Services
  const { data: services, error: sErr } = await supabase
    .from("services")
    .select("id, cover_image_url, gallery_image_urls, verification_document_url");
  
  let servicesCoverFb = 0;
  let servicesCoverSb = 0;
  let servicesCoverBase64 = 0;
  let servicesCoverNull = 0;

  let servicesGalleryFb = 0;
  let servicesGallerySb = 0;
  let servicesGalleryBase64 = 0;

  let servicesVerifFb = 0;
  let servicesVerifSb = 0;
  let servicesVerifBase64 = 0;

  for (const s of services || []) {
    const cov = s.cover_image_url;
    if (!cov) servicesCoverNull++;
    else if (cov.startsWith("data:")) servicesCoverBase64++;
    else if (cov.includes("firebasestorage")) servicesCoverFb++;
    else if (cov.includes("supabase.co")) servicesCoverSb++;

    if (Array.isArray(s.gallery_image_urls)) {
      for (const g of s.gallery_image_urls) {
        if (!g) continue;
        if (g.startsWith("data:")) servicesGalleryBase64++;
        else if (g.includes("firebasestorage")) servicesGalleryFb++;
        else if (g.includes("supabase.co")) servicesGallerySb++;
      }
    }

    const vDoc = s.verification_document_url;
    if (vDoc) {
      if (vDoc.startsWith("data:")) servicesVerifBase64++;
      else if (vDoc.includes("firebasestorage")) servicesVerifFb++;
      else if (vDoc.includes("supabase.co")) servicesVerifSb++;
    }
  }

  console.log(`Services (Total ${services?.length || 0}):`);
  console.log("  Cover:", { nullOrEmpty: servicesCoverNull, firebase: servicesCoverFb, supabase: servicesCoverSb, base64: servicesCoverBase64 });
  console.log("  Gallery items:", { firebase: servicesGalleryFb, supabase: servicesGallerySb, base64: servicesGalleryBase64 });
  console.log("  Verification doc:", { firebase: servicesVerifFb, supabase: servicesVerifSb, base64: servicesVerifBase64 });

  // Community Posts
  const { data: posts, error: postErr } = await supabase
    .from("posts")
    .select("id, image_urls");
  
  let postsFb = 0;
  let postsSb = 0;
  let postsBase64 = 0;
  for (const post of posts || []) {
    if (Array.isArray(post.image_urls)) {
      for (const img of post.image_urls) {
        if (!img) continue;
        if (img.startsWith("data:")) postsBase64++;
        else if (img.includes("firebasestorage")) postsFb++;
        else if (img.includes("supabase.co")) postsSb++;
      }
    }
  }
  console.log(`Posts (Total ${posts?.length || 0}) images:`, { firebase: postsFb, supabase: postsSb, base64: postsBase64 });

  // Messages
  const { data: messages, error: mErr } = await supabase
    .from("messages")
    .select("id, content");
  
  let msgFb = 0;
  let msgSb = 0;
  let msgBase64 = 0;
  for (const m of messages || []) {
    const c = m.content;
    if (!c || typeof c !== "string") continue;
    if (c.startsWith("data:")) msgBase64++;
    else if (c.includes("firebasestorage")) msgFb++;
    else if (c.includes("supabase.co")) msgSb++;
  }
  console.log(`Messages (Total ${messages?.length || 0}) media:`, { firebase: msgFb, supabase: msgSb, base64: msgBase64 });

  // Identity documents
  const { data: identityDocs, error: idErr } = await supabase
    .from("identity_documents")
    .select("id, document_url");
  
  let idFb = 0;
  let idSb = 0;
  let idBase64 = 0;
  for (const doc of identityDocs || []) {
    const u = doc.document_url;
    if (!u) continue;
    if (u.startsWith("data:")) idBase64++;
    else if (u.includes("firebasestorage")) idFb++;
    else if (u.includes("supabase.co")) idSb++;
  }
  console.log(`Identity Documents (Total ${identityDocs?.length || 0}):`, { firebase: idFb, supabase: idSb, base64: idBase64 });

  // Save audit data
  const outPath = path.join(__dirname, "reports/audit-storage-complete.json");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(
    outPath,
    JSON.stringify(
      {
        timestamp: new Date().toISOString(),
        firebaseFilesCount: fbFiles.length,
        firebaseBreakdown: fbByPrefix,
        supabaseBuckets: buckets,
        databaseReferences: {
          profiles: { total: profiles?.length, firebase: profileFbCount, supabase: profileSbCount, base64: profileBase64Count },
          services: { total: services?.length, coverFb: servicesCoverFb, coverSb: servicesCoverSb, galleryFb: servicesGalleryFb, gallerySb: servicesGallerySb },
          posts: { total: posts?.length, fb: postsFb, sb: postsSb, base64: postsBase64 },
          messages: { total: messages?.length, fb: msgFb, sb: msgSb, base64: msgBase64 },
          identityDocs: { total: identityDocs?.length, fb: idFb, sb: idSb, base64: idBase64 },
        },
        fbFileListSample: fbFiles.slice(0, 50).map((f) => ({
          name: f.name,
          size: f.metadata.size,
          contentType: f.metadata.contentType,
          updated: f.metadata.updated,
        })),
      },
      null,
      2,
    ),
    "utf8",
  );
  console.log(`\nDetailed report written to: ${outPath}`);
}

main().catch(console.error);
