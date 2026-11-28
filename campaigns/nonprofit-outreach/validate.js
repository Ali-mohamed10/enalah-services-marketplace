#!/usr/bin/env node

/**
 * Pre-Flight Validator — Non-Profit Outreach Campaign
 * Validates all recipient records, syntax, deduplication, and suppression.
 */

const fs = require("fs");
const path = require("path");
const { validateRecipientsList } = require("./utils/validator");

const RECIPIENTS_PATH = path.resolve(__dirname, "./recipients.json");

function runValidation() {
  console.log("🔍 Starting Pre-Flight Recipient Validation...");

  if (!fs.existsSync(RECIPIENTS_PATH)) {
    console.error("❌ Recipients file not found at:", RECIPIENTS_PATH);
    process.exit(1);
  }

  const recipients = JSON.parse(fs.readFileSync(RECIPIENTS_PATH, "utf8"));
  const report = validateRecipientsList(recipients);

  console.log("\n=======================================================");
  console.log(`📊 RECIPIENT AUDIT REPORT (${report.total} Total Records)`);
  console.log("=======================================================");
  console.log(`✅ Valid & Eligible:  ${report.validCount}`);
  console.log(`❌ Invalid / Blocked: ${report.invalidCount}`);
  console.log("-------------------------------------------------------");

  console.log(
    "ID".padEnd(4) +
    " | " +
    "Organization Name".padEnd(42) +
    " | " +
    "Email Address".padEnd(30) +
    " | " +
    "Status".padEnd(10) +
    " | " +
    "Notes / Flags"
  );
  console.log("-".repeat(110));

  for (const item of report.details) {
    const status = item.valid ? "✅ VALID" : "❌ INVALID";
    const notes = [
      ...item.errors.map((e) => `[ERR: ${e}]`),
      ...item.warnings.map((w) => `[WARN: ${w}]`),
    ].join(" ");

    console.log(
      String(item.id).padEnd(4) +
      " | " +
      item.organizationName.padEnd(42) +
      " | " +
      item.email.padEnd(30) +
      " | " +
      status.padEnd(10) +
      " | " +
      (notes || "None (Ready)")
    );
  }

  console.log("=======================================================\n");

  if (report.invalidCount > 0) {
    console.error(`⚠️ Found ${report.invalidCount} invalid record(s). Please review errors before launching.`);
    process.exit(1);
  } else {
    console.log("🎉 All 30 recipient records are structurally valid and eligible for sending!");
  }
}

runValidation();
