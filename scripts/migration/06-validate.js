/**
 * Compare Firebase source export counts vs Supabase table counts.
 * Usage: node 06-validate.js
 */
import fs from "node:fs";
import path from "node:path";
import { getMigrationRoot } from "./lib/firebaseAdmin.js";
import { getSupabaseAdmin } from "./lib/supabaseAdmin.js";
import { IMPORT_PLAN } from "./lib/collections.js";
import { MigrationReport, safeLog } from "./lib/report.js";

async function countTable(supabase, table) {
  const { count, error } = await supabase
    .from(table)
    .select("*", { count: "exact", head: true });
  if (error) throw error;
  return count ?? 0;
}

async function main() {
  const report = new MigrationReport("06-validate");
  const root = getMigrationRoot();
  const dataDir = path.join(root, "data", "firestore");
  const supabase = getSupabaseAdmin();

  const byTable = {};

  for (const step of IMPORT_PLAN) {
    const file = path.join(dataDir, `${step.source}.json`);
    let sourceCount = null;
    if (fs.existsSync(file)) {
      sourceCount = JSON.parse(fs.readFileSync(file, "utf8")).length;
    }

    let destCount = null;
    try {
      destCount = await countTable(supabase, step.table);
    } catch (err) {
      report.error(`Count failed for ${step.table}`, { message: err.message });
    }

    const key = `${step.source}->${step.table}`;
    byTable[key] = { sourceCount, destCount };
    if (
      sourceCount != null &&
      destCount != null &&
      sourceCount !== destCount &&
      // admin + user notifications merge into same table
      !(step.table === "notifications" && step.source !== "notifications")
    ) {
      report.warn("Count mismatch", { key, sourceCount, destCount });
      report.inc("mismatches");
    } else {
      report.inc("matchedOrSkipped");
    }
  }

  // Auth users
  const authFile = path.join(root, "data", "auth", "users.json");
  if (fs.existsSync(authFile)) {
    const authCount = JSON.parse(fs.readFileSync(authFile, "utf8")).length;
    const { count: profileCount } = await supabase
      .from("profiles")
      .select("*", { count: "exact", head: true });
    byTable["auth.users->profiles"] = {
      sourceCount: authCount,
      destCount: profileCount,
    };
  }

  // Sample orphan checks
  const { data: orders } = await supabase
    .from("orders")
    .select("id, buyer_id, seller_id")
    .limit(50);
  for (const o of orders || []) {
    for (const col of ["buyer_id", "seller_id"]) {
      const { data } = await supabase
        .from("profiles")
        .select("id")
        .eq("id", o[col])
        .maybeSingle();
      if (!data) {
        report.warn("Orphan order FK", { orderId: o.id, col, value: o[col] });
        report.inc("orphanFks");
      }
    }
  }

  report.setMeta("tables", byTable);
  report.write();
  safeLog("Validation complete", report.counts);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
