#!/usr/bin/env node

/**
 * Opt-Out / Suppression List CLI Tool
 * Manage unsubscribe requests locally and sync with Supabase
 */

const fs = require("fs");
const path = require("path");

const localEnvPath = path.resolve(__dirname, "./.env");
const backendEnvPath = path.resolve(__dirname, "../../marketplace-payment-gateway-main/.env");
if (fs.existsSync(localEnvPath)) require("dotenv").config({ path: localEnvPath });
if (fs.existsSync(backendEnvPath)) require("dotenv").config({ path: backendEnvPath });

const UNSUBSCRIBE_FILE = path.resolve(__dirname, "./unsubscribed.json");

function loadUnsubscribed() {
  if (fs.existsSync(UNSUBSCRIBE_FILE)) {
    try {
      return JSON.parse(fs.readFileSync(UNSUBSCRIBE_FILE, "utf8"));
    } catch {
      return [];
    }
  }
  return [];
}

function saveUnsubscribed(list) {
  fs.writeFileSync(UNSUBSCRIBE_FILE, JSON.stringify(list, null, 2), "utf8");
}

async function addEmail(email, reason = "manual_admin_request") {
  const normalized = (email || "").trim().toLowerCase();
  if (!normalized || !normalized.includes("@")) {
    console.error("❌ Invalid email address provided:", email);
    process.exit(1);
  }

  const list = loadUnsubscribed();
  const exists = list.some((item) => (typeof item === "string" ? item : item.email) === normalized);

  if (exists) {
    console.log(`ℹ️ Email is already on the suppression list: ${normalized}`);
    return;
  }

  const record = {
    email: normalized,
    reason,
    timestamp: new Date().toISOString(),
  };

  list.push(record);
  saveUnsubscribed(list);
  console.log(`✅ Added to local suppression list: ${normalized}`);

  // Sync to Supabase if credentials are present
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (supabaseUrl && serviceKey) {
    try {
      let createClient;
      try {
        createClient = require("@supabase/supabase-js").createClient;
      } catch {
        createClient = require("../../marketplace-payment-gateway-main/node_modules/@supabase/supabase-js").createClient;
      }
      const supabase = createClient(supabaseUrl, serviceKey);
      const { error } = await supabase.from("campaign_opt_outs").upsert({
        email: normalized,
        campaign_id: "nonprofit_outreach_2026",
        reason,
        unsubscribed_at: new Date().toISOString(),
      });
      if (error) {
        console.warn("⚠️ Database sync warning:", error.message);
      } else {
        console.log("✅ Synced to Supabase campaign_opt_outs table.");
      }
    } catch (dbErr) {
      console.warn("⚠️ Database connection failed:", dbErr.message);
    }
  }
}

function listEmails() {
  const list = loadUnsubscribed();
  console.log(`\n📋 Suppression List contains ${list.length} address(es):`);
  console.log("-".repeat(50));
  list.forEach((item, index) => {
    const email = typeof item === "string" ? item : item.email;
    const time = item.timestamp ? ` (Date: ${item.timestamp})` : "";
    console.log(`${index + 1}. ${email}${time}`);
  });
  console.log("-".repeat(50) + "\n");
}

async function main() {
  const args = process.argv.slice(2);
  const action = args[0];
  const targetEmail = args[1];

  if (action === "add" && targetEmail) {
    await addEmail(targetEmail, args[2] || "manual_admin_request");
  } else if (action === "list") {
    listEmails();
  } else {
    console.log("Usage:");
    console.log("  node unsubscribe-cli.js add <email> [reason]");
    console.log("  node unsubscribe-cli.js list");
  }
}

main();
