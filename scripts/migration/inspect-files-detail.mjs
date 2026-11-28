import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getStorageBucket } from "./lib/firebaseAdmin.js";
import { getSupabaseAdmin } from "./lib/supabaseAdmin.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  const bucket = getStorageBucket();
  const [fbFiles] = await bucket.getFiles();
  const supabase = getSupabaseAdmin();

  const byPrefix = {};
  for (const f of fbFiles) {
    const prefix = f.name.split("/")[0];
    if (!byPrefix[prefix]) byPrefix[prefix] = [];
    byPrefix[prefix].push({
      name: f.name,
      size: parseInt(f.metadata.size || "0", 10),
      contentType: f.metadata.contentType,
    });
  }

  for (const [p, list] of Object.entries(byPrefix)) {
    console.log(`\nPrefix: ${p} (${list.length} files)`);
    console.log("Sample 5:", list.slice(0, 5));
  }

  // Let's also check profiles in Supabase and match with profile-images
  console.log("\n--- Checking profile-images mapping ---");
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, firebase_uid, profile_image_url");

  const pMap = new Map();
  for (const p of profiles || []) {
    if (p.id) pMap.set(p.id, p);
    if (p.firebase_uid) pMap.set(p.firebase_uid, p);
  }

  const profileFiles = byPrefix["profile-images"] || [];
  let matchedProfiles = 0;
  let unmatchedProfiles = 0;
  for (const pf of profileFiles) {
    // format is typically profile-images/<uid>/... or profile-images/<filename>
    const parts = pf.name.split("/");
    const uidOrName = parts[1];
    if (pMap.has(uidOrName)) {
      matchedProfiles++;
    } else {
      unmatchedProfiles++;
      console.log("Unmatched profile file:", pf.name);
    }
  }
  console.log(`Profile files: ${profileFiles.length}, Matched: ${matchedProfiles}, Unmatched: ${unmatchedProfiles}`);

  // Let's check verification files
  console.log("\n--- Checking verification files ---");
  const verifFiles = byPrefix["verification"] || [];
  console.log(`Verification files total: ${verifFiles.length}`);
  console.log("All verification paths:", verifFiles.map((v) => v.name));

  // Let's check chat files
  console.log("\n--- Checking chat files ---");
  const chatFiles = byPrefix["chat"] || [];
  console.log(`Chat files total: ${chatFiles.length}`);
  console.log("All chat paths:", chatFiles.map((c) => c.name));

  // Let's check services files in Firebase vs Supabase
  console.log("\n--- Checking services files in Firebase vs Supabase ---");
  const fbServices = byPrefix["services"] || [];
  console.log(`Services files in Firebase: ${fbServices.length}`);
  
  // List Supabase services bucket objects
  const { data: sbServices, error: sbErr } = await supabase.rpc("execute_sql", {
    query: "SELECT name, metadata->>'size' as size FROM storage.objects WHERE bucket_id = 'services'",
  }).catch(() => ({ data: null }));

  console.log("Supabase objects count in services:", sbServices ? sbServices.length : "check direct query");
}

main().catch(console.error);
