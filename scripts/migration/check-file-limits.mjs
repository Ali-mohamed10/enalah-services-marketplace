import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const inventory = JSON.parse(
  fs.readFileSync(path.join(__dirname, "data/full-firebase-storage-inventory.json"), "utf8")
);

const limits = {
  "profile-images": 2097152,
  services: 5242880,
  chat: 26214400,
  verification: 5242880,
};

for (const [bucket, files] of Object.entries(inventory)) {
  if (bucket === "backups" || bucket === "other") continue;
  const limit = limits[bucket];
  const oversized = files.filter((f) => f.size > limit);
  console.log(`Bucket ${bucket}: ${files.length} files. Oversized (> ${limit} bytes): ${oversized.length}`);
  if (oversized.length > 0) {
    console.log("  Oversized files:", oversized.map((f) => `${f.name} (${f.size} bytes)`));
  }
}
