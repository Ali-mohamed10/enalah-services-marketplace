import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import { getFirestore } from "./lib/firebaseAdmin.js";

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

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

function formatTimestamp(ts) {
  if (!ts) return null;
  if (typeof ts.toDate === "function") return ts.toDate().toISOString();
  if (ts._seconds) return new Date(ts._seconds * 1000).toISOString();
  if (typeof ts === "string") return ts;
  return null;
}

async function run() {
  console.log("=== Auditing Firestore vs Supabase Services ===");

  // 1. Fetch all Firestore services
  const db = getFirestore();
  const firestoreSnap = await db.collection("services").get();
  const firestoreDocs = new Map();
  firestoreSnap.forEach((doc) => {
    firestoreDocs.set(doc.id, { id: doc.id, ...doc.data() });
  });
  console.log(`Live Firestore services count: ${firestoreDocs.size}`);

  // 2. Fetch all Supabase services (paginate to be safe)
  let supabaseServices = [];
  let page = 0;
  const pageSize = 100;
  while (true) {
    const { data, error } = await supabase
      .from("services")
      .select("*")
      .range(page * pageSize, (page + 1) * pageSize - 1);

    if (error) {
      console.error("Error querying Supabase:", error);
      process.exit(1);
    }
    if (!data || data.length === 0) break;
    supabaseServices = supabaseServices.concat(data);
    if (data.length < pageSize) break;
    page++;
  }
  console.log(`Supabase services count: ${supabaseServices.length}`);

  const supabaseMap = new Map();
  supabaseServices.forEach((s) => supabaseMap.set(s.id, s));

  // 3. Comparison
  const report = {
    auditedAt: new Date().toISOString(),
    firestoreCount: firestoreDocs.size,
    supabaseCount: supabaseServices.length,
    matchingIdsCount: 0,
    missingInSupabase: [],
    extraInSupabase: [],
    statusBreakdown: {
      firestore: {},
      supabase: {},
    },
    legacyPublishedDrafted: [], // Services with missing status in Firestore that got marked as 'draft'
    fieldMismatches: [],
    reconciliationSummary: {},
  };

  for (const [id, fbDoc] of firestoreDocs.entries()) {
    const fbStatus = fbDoc.status || "undefined (legacy)";
    report.statusBreakdown.firestore[fbStatus] =
      (report.statusBreakdown.firestore[fbStatus] || 0) + 1;

    const sbRow = supabaseMap.get(id);
    if (!sbRow) {
      report.missingInSupabase.push({ id, title: fbDoc.title });
      continue;
    }

    report.matchingIdsCount++;
    report.statusBreakdown.supabase[sbRow.status] =
      (report.statusBreakdown.supabase[sbRow.status] || 0) + 1;

    // Check for legacy published issue:
    if (!fbDoc.status && sbRow.status === "draft") {
      report.legacyPublishedDrafted.push({
        id,
        title: fbDoc.title,
        userId: fbDoc.userId,
        price: fbDoc.price,
        category: fbDoc.category || fbDoc.mainCategory,
        createdAt: formatTimestamp(fbDoc.createdAt),
      });
    }

    // Check critical fields
    const mismatches = [];
    if (fbDoc.title && sbRow.title !== fbDoc.title) {
      mismatches.push({
        field: "title",
        firestore: fbDoc.title,
        supabase: sbRow.title,
      });
    }

    // Seller ID (note: uid conversion)
    const expectedUserId = fbDoc.userId;
    // In our migration, userId may be Firebase UID or mapped profile UUID
    if (expectedUserId && sbRow.user_id !== expectedUserId) {
      // Check if user exists with this firebase uid
      mismatches.push({
        field: "user_id",
        firestore: expectedUserId,
        supabase: sbRow.user_id,
      });
    }

    // Cover Image
    if (fbDoc.coverImageUrl && !sbRow.cover_image_url) {
      mismatches.push({
        field: "cover_image_url",
        firestore: fbDoc.coverImageUrl,
        supabase: sbRow.cover_image_url,
      });
    }

    // Gallery count
    const fbGalleries = Array.isArray(fbDoc.galleryImageUrls)
      ? fbDoc.galleryImageUrls
      : [];
    const sbGalleries = Array.isArray(sbRow.gallery_image_urls)
      ? sbRow.gallery_image_urls
      : [];
    if (fbGalleries.length !== sbGalleries.length) {
      mismatches.push({
        field: "gallery_length",
        firestoreCount: fbGalleries.length,
        supabaseCount: sbGalleries.length,
      });
    }

    if (mismatches.length > 0) {
      report.fieldMismatches.push({ id, mismatches });
    }
  }

  for (const [id] of supabaseMap.entries()) {
    if (!firestoreDocs.has(id)) {
      report.extraInSupabase.push(id);
    }
  }

  report.reconciliationSummary = {
    totalEligibleInFirestore: firestoreDocs.size,
    totalInSupabase: supabaseServices.length,
    missingServicesCount: report.missingInSupabase.length,
    extraServicesCount: report.extraInSupabase.length,
    legacyPublishedDraftedCount: report.legacyPublishedDrafted.length,
    totalPublishedInSupabase: report.statusBreakdown.supabase["published"] || 0,
    expectedPublishedInSupabase:
      (report.statusBreakdown.firestore["published"] || 0) +
      report.legacyPublishedDrafted.length,
  };

  const reportPath = path.join(
    __dirname,
    "reports/services-reconciliation-report.json",
  );
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), "utf8");

  console.log("\n================ RECONCILIATION SUMMARY ================");
  console.log(`Firestore Total Services: ${report.firestoreCount}`);
  console.log(`Supabase Total Services: ${report.supabaseCount}`);
  console.log(`Matching IDs: ${report.matchingIdsCount}`);
  console.log(`Missing in Supabase: ${report.missingInSupabase.length}`);
  console.log(`Extra in Supabase: ${report.extraInSupabase.length}`);
  console.log(
    `Legacy Published Services Inadvertently Marked as 'draft': ${report.legacyPublishedDrafted.length}`,
  );
  console.log(
    `Current Published in Supabase: ${report.statusBreakdown.supabase["published"] || 0}`,
  );
  console.log(
    `Expected Published in Supabase: ${report.reconciliationSummary.expectedPublishedInSupabase}`,
  );
  console.log(`Report written to: ${reportPath}`);
  console.log("========================================================\n");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
