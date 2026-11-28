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

  console.log(`Analyzing ${fbFiles.length} Firebase files...`);

  const inventory = {
    "profile-images": [],
    services: [],
    verification: [],
    chat: [],
    backups: [],
    other: [],
  };

  for (const f of fbFiles) {
    const parts = f.name.split("/");
    const prefix = parts[0];
    const item = {
      name: f.name,
      size: parseInt(f.metadata.size || "0", 10),
      contentType: f.metadata.contentType || "application/octet-stream",
      updated: f.metadata.updated,
      md5Hash: f.metadata.md5Hash,
    };

    if (inventory[prefix]) {
      inventory[prefix].push(item);
    } else {
      inventory.other.push(item);
    }
  }

  console.log("Counts:", {
    "profile-images": inventory["profile-images"].length,
    services: inventory.services.length,
    verification: inventory.verification.length,
    chat: inventory.chat.length,
    backups: inventory.backups.length,
    other: inventory.other.length,
  });

  // Check which services files exist in Supabase storage
  const { data: sbServicesFiles } = await supabase
    .from("objects")
    .select("name, metadata")
    .eq("bucket_id", "services");

  const sbServicesSet = new Set((sbServicesFiles || []).map((x) => x.name));
  let missingServicesFiles = [];
  let existingServicesFiles = [];

  for (const f of inventory.services) {
    // In Firebase: services/<serviceId>/cover.webp or services/<serviceId>/gallery/...
    // Let's check how it's named in Supabase
    // In Supabase, migrate-service-images uploaded as `<serviceId>/cover.webp` (without leading `services/` prefix!)
    const relPath = f.name.replace(/^services\//, "");
    if (sbServicesSet.has(relPath) || sbServicesSet.has(f.name)) {
      existingServicesFiles.push(f.name);
    } else {
      missingServicesFiles.push(f.name);
    }
  }

  console.log(`Services files: ${existingServicesFiles.length} already in Supabase, ${missingServicesFiles.length} missing in Supabase.`);
  if (missingServicesFiles.length > 0) {
    console.log("Missing services files:", missingServicesFiles);
  }

  // Save full inventory to file
  const outPath = path.join(__dirname, "data/full-firebase-storage-inventory.json");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(inventory, null, 2), "utf8");
  console.log(`Saved full inventory to ${outPath}`);
}

main().catch(console.error);
