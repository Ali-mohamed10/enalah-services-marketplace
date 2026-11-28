import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, ".env") });
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const SUPABASE_URL =
  process.env.SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  "https://tucgqsmcdavujexjbwcg.supabase.co";

const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error("Missing SUPABASE_URL or SUPABASE_KEY");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const INPUT_FILE = path.join(__dirname, "data/services-images-to-migrate.json");
const SQL_OUTPUT_FILE = path.join(__dirname, "data/update-services-images.sql");
const REPORT_OUTPUT_FILE = path.join(
  __dirname,
  "reports/services-images-migration-report.json",
);

async function fetchWithRetry(url, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      const arrayBuffer = await res.arrayBuffer();
      return Buffer.from(arrayBuffer);
    } catch (err) {
      if (attempt === retries) throw err;
      console.warn(`[Retry ${attempt}/${retries}] Fetch failed: ${err.message}`);
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  }
}

async function optimizeImage(buffer, maxWidth = 1200, maxHeight = 1200) {
  return sharp(buffer)
    .resize({
      width: maxWidth,
      height: maxHeight,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 82, effort: 4 })
    .toBuffer();
}

async function uploadToSupabase(storagePath, buffer) {
  const { data, error } = await supabase.storage
    .from("services")
    .upload(storagePath, buffer, {
      contentType: "image/webp",
      upsert: true,
      cacheControl: "31536000",
    });

  if (error) throw error;
  return `${SUPABASE_URL}/storage/v1/object/public/services/${storagePath}`;
}

async function run() {
  console.log("=== Starting Service Images Migration ===");
  if (!fs.existsSync(INPUT_FILE)) {
    console.error(`Input file not found: ${INPUT_FILE}`);
    process.exit(1);
  }

  const services = JSON.parse(fs.readFileSync(INPUT_FILE, "utf8"));
  console.log(`Loaded ${services.length} services to process.`);

  const report = {
    startedAt: new Date().toISOString(),
    totalServices: services.length,
    processedServices: 0,
    failedServices: [],
    totalImages: 0,
    successfulImages: 0,
    failedImages: [],
    originalTotalBytes: 0,
    optimizedTotalBytes: 0,
    servicesUpdates: [],
  };

  const sqlStatements = [
    "-- Migration: Rewrite service image URLs from Firebase to Supabase Storage",
    `-- Generated on: ${new Date().toISOString()}`,
    "BEGIN;",
    "",
  ];

  for (let idx = 0; idx < services.length; idx++) {
    const s = services[idx];
    const serviceId = s.id;
    console.log(`\n[${idx + 1}/${services.length}] Processing service: ${serviceId}`);

    let newCoverUrl = s.cover_image_url;
    const newGalleryUrls = [];
    let serviceHasError = false;

    // 1. Process Cover Image
    if (s.cover_image_url && s.cover_image_url.includes("firebasestorage")) {
      report.totalImages++;
      const storagePath = `${serviceId}/cover.webp`;
      try {
        const origBuf = await fetchWithRetry(s.cover_image_url);
        report.originalTotalBytes += origBuf.length;

        const optBuf = await optimizeImage(origBuf, 1200, 1200);
        report.optimizedTotalBytes += optBuf.length;

        newCoverUrl = await uploadToSupabase(storagePath, optBuf);
        report.successfulImages++;

        const savingPct = (
          (1 - optBuf.length / origBuf.length) *
          100
        ).toFixed(1);
        console.log(
          `  Cover: ${(origBuf.length / 1024).toFixed(1)}KB -> ${(optBuf.length / 1024).toFixed(1)}KB (-${savingPct}%) => ${newCoverUrl}`,
        );
      } catch (err) {
        serviceHasError = true;
        console.error(`  ERROR processing cover for ${serviceId}:`, err.message);
        report.failedImages.push({
          serviceId,
          type: "cover",
          url: s.cover_image_url,
          error: err.message,
        });
      }
    } else if (s.cover_image_url && s.cover_image_url.includes("supabase.co")) {
      newCoverUrl = s.cover_image_url;
    }

    // 2. Process Gallery Images
    const currentGalleries = Array.isArray(s.gallery_image_urls)
      ? s.gallery_image_urls
      : [];

    for (let gIdx = 0; gIdx < currentGalleries.length; gIdx++) {
      const gUrl = currentGalleries[gIdx];
      if (gUrl && gUrl.includes("firebasestorage")) {
        report.totalImages++;
        const storagePath = `${serviceId}/gallery/img_${gIdx}.webp`;
        try {
          const origBuf = await fetchWithRetry(gUrl);
          report.originalTotalBytes += origBuf.length;

          const optBuf = await optimizeImage(origBuf, 1200, 1200);
          report.optimizedTotalBytes += optBuf.length;

          const upUrl = await uploadToSupabase(storagePath, optBuf);
          newGalleryUrls.push(upUrl);
          report.successfulImages++;

          const savingPct = (
            (1 - optBuf.length / origBuf.length) *
            100
          ).toFixed(1);
          console.log(
            `  Gallery #${gIdx}: ${(origBuf.length / 1024).toFixed(1)}KB -> ${(optBuf.length / 1024).toFixed(1)}KB (-${savingPct}%) => ${upUrl}`,
          );
        } catch (err) {
          serviceHasError = true;
          console.error(
            `  ERROR processing gallery #${gIdx} for ${serviceId}:`,
            err.message,
          );
          report.failedImages.push({
            serviceId,
            type: "gallery",
            index: gIdx,
            url: gUrl,
            error: err.message,
          });
          newGalleryUrls.push(gUrl); // keep fallback
        }
      } else {
        newGalleryUrls.push(gUrl);
      }
    }

    if (serviceHasError) {
      report.failedServices.push(serviceId);
    } else {
      report.processedServices++;
    }

    // Build SQL statement
    const escapedCover = newCoverUrl ? `'${newCoverUrl.replace(/'/g, "''")}'` : "NULL";
    const escapedGallery =
      newGalleryUrls.length > 0
        ? `ARRAY[${newGalleryUrls.map((u) => `'${u.replace(/'/g, "''")}'`).join(", ")}]::text[]`
        : "ARRAY[]::text[]";

    sqlStatements.push(
      `UPDATE public.services SET cover_image_url = ${escapedCover}, gallery_image_urls = ${escapedGallery} WHERE id = '${serviceId}';`,
    );

    report.servicesUpdates.push({
      serviceId,
      oldCover: s.cover_image_url,
      newCover: newCoverUrl,
      oldGallery: s.gallery_image_urls,
      newGallery: newGalleryUrls,
    });
  }

  sqlStatements.push("", "COMMIT;", "");

  fs.mkdirSync(path.dirname(SQL_OUTPUT_FILE), { recursive: true });
  fs.writeFileSync(SQL_OUTPUT_FILE, sqlStatements.join("\n"), "utf8");
  console.log(`\nGenerated SQL script: ${SQL_OUTPUT_FILE}`);

  report.completedAt = new Date().toISOString();
  report.bytesSaved = report.originalTotalBytes - report.optimizedTotalBytes;
  report.totalSavingPercent = report.originalTotalBytes
    ? ((report.bytesSaved / report.originalTotalBytes) * 100).toFixed(1) + "%"
    : "0%";

  fs.mkdirSync(path.dirname(REPORT_OUTPUT_FILE), { recursive: true });
  fs.writeFileSync(REPORT_OUTPUT_FILE, JSON.stringify(report, null, 2), "utf8");
  console.log(`Generated migration report: ${REPORT_OUTPUT_FILE}`);

  console.log("\n================ MIGRATION SUMMARY ================");
  console.log(`Total services: ${report.totalServices}`);
  console.log(`Successfully processed services: ${report.processedServices}`);
  console.log(`Failed services: ${report.failedServices.length}`);
  console.log(`Total images: ${report.totalImages}`);
  console.log(`Successfully migrated images: ${report.successfulImages}`);
  console.log(`Failed images: ${report.failedImages.length}`);
  console.log(
    `Original size: ${(report.originalTotalBytes / 1024 / 1024).toFixed(2)} MB`,
  );
  console.log(
    `Optimized WebP size: ${(report.optimizedTotalBytes / 1024 / 1024).toFixed(2)} MB`,
  );
  console.log(
    `Bandwidth saved: ${(report.bytesSaved / 1024 / 1024).toFixed(2)} MB (${report.totalSavingPercent})`,
  );
  console.log("===================================================");
}

run().catch((err) => {
  console.error("FATAL ERROR:", err);
  process.exit(1);
});
