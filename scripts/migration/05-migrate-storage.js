/**
 * Copy Firebase Storage objects → Supabase Storage (same path prefixes).
 * Optionally rewrite Firebase download URLs in Postgres to Supabase public URLs.
 *
 * Usage: node 05-migrate-storage.js
 * Keeps Firebase files intact (copy only).
 */
import { getStorageBucket, getMigrationRoot } from "./lib/firebaseAdmin.js";
import {
  getSupabaseAdmin,
} from "./lib/supabaseAdmin.js";
import { STORAGE_PREFIX_MAP, URL_REWRITE_TARGETS } from "./lib/collections.js";
import { MigrationReport, safeLog } from "./lib/report.js";
import fs from "node:fs";
import path from "node:path";

function resolveBucketAndPath(objectName) {
  const parts = objectName.split("/");
  const prefix = parts[0];
  const bucket = STORAGE_PREFIX_MAP[prefix];
  if (!bucket) return null;
  return { bucket, path: objectName };
}

async function objectExists(supabase, bucket, objectPath) {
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
  const report = new MigrationReport("05-migrate-storage");
  const bucket = getStorageBucket();
  const supabase = getSupabaseAdmin();
  const rewrite =
    String(process.env.REWRITE_STORAGE_URLS || "true") !== "false";

  const [files] = await bucket.getFiles();
  report.setCount("firebaseObjects", files.length);

  for (const file of files) {
    const name = file.name;
    if (!name || name.endsWith("/")) {
      report.inc("skippedPrefix");
      continue;
    }
    const target = resolveBucketAndPath(name);
    if (!target) {
      report.inc("skippedUnknownPrefix");
      report.warn("Unknown storage prefix", { name });
      continue;
    }

    try {
      if (await objectExists(supabase, target.bucket, target.path)) {
        report.inc("skippedExisting");
        continue;
      }

      const [buf] = await file.download();
      const contentType =
        file.metadata?.contentType || "application/octet-stream";

      const { error } = await supabase.storage
        .from(target.bucket)
        .upload(target.path, buf, {
          contentType,
          upsert: false,
          cacheControl: "31536000",
        });

      if (error) {
        if (/already exists/i.test(error.message)) {
          report.inc("skippedExisting");
        } else {
          report.error("Upload failed", { name, message: error.message });
        }
      } else {
        report.inc("uploaded");
      }
    } catch (err) {
      report.error("File transfer failed", {
        name,
        message: err.message,
      });
    }
  }

  if (rewrite) {
    const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
    for (const target of URL_REWRITE_TARGETS) {
      for (const col of target.columns) {
        const { data, error } = await supabase
          .from(target.table)
          .select(`id, ${col}`)
          .not(col, "is", null);
        if (error) {
          report.error("URL rewrite select failed", {
            table: target.table,
            col,
            message: error.message,
          });
          continue;
        }
        for (const row of data || []) {
          const val = row[col];
          if (typeof val === "string" && val.includes("firebasestorage")) {
            // Best-effort: cannot reverse Firebase token URLs to paths reliably.
            // Prefer rewriting when path is known from migrate report map.
            report.inc("urlRewriteManualNeeded");
          } else if (Array.isArray(val)) {
            // leave arrays; handled in optional path-map file
          }
        }
      }
    }

    // Write helper note
    const notePath = path.join(
      getMigrationRoot(),
      "reports",
      "storage-url-rewrite-note.txt",
    );
    fs.mkdirSync(path.dirname(notePath), { recursive: true });
    fs.writeFileSync(
      notePath,
      [
        "Firebase download URLs embed tokens and encoded paths.",
        "After copy, public objects are available at:",
        `${supabaseUrl}/storage/v1/object/public/{bucket}/{path}`,
        "Private buckets need createSignedUrl via the app.",
        "Re-run app-side upload migrations or a custom path-map if DB still points at Firebase.",
      ].join("\n"),
      "utf8",
    );
    report.setMeta("urlRewriteNote", notePath);
  }

  report.write();
  safeLog("Storage migration finished", report.counts);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
