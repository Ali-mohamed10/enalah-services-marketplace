#!/usr/bin/env node

/**
 * Preview Generator — Non-Profit Outreach Campaign
 * Generates an actual personalized HTML file and terminal plain-text output
 */

const fs = require("fs");
const path = require("path");
const { buildUnsubscribeUrl } = require("./utils/token");

const RECIPIENTS_PATH = path.resolve(__dirname, "./recipients.json");
const HTML_TEMPLATE_PATH = path.resolve(__dirname, "./templates/email-template.html");
const TXT_TEMPLATE_PATH = path.resolve(__dirname, "./templates/email-template.txt");
const OUTPUT_HTML_PATH = path.resolve(__dirname, "./preview.html");

function parseArgs() {
  const args = process.argv.slice(2);
  let recipientIndex = 0; // Default to first recipient
  for (let i = 0; i < args.length; i++) {
    if ((args[i] === "--index" || args[i] === "-i") && args[i + 1]) {
      recipientIndex = parseInt(args[i + 1], 10);
    } else if ((args[i] === "--id") && args[i + 1]) {
      const targetId = parseInt(args[i + 1], 10);
      recipientIndex = targetId - 1;
    }
  }
  return { recipientIndex: Math.max(0, recipientIndex) };
}

function runPreview() {
  console.log("🔍 Loading recipients and templates...");

  if (!fs.existsSync(RECIPIENTS_PATH)) {
    console.error("❌ Recipients file not found at:", RECIPIENTS_PATH);
    process.exit(1);
  }

  const recipients = JSON.parse(fs.readFileSync(RECIPIENTS_PATH, "utf8"));
  const { recipientIndex } = parseArgs();

  const recipient = recipients[recipientIndex] || recipients[0];
  if (!recipient) {
    console.error("❌ Recipient not found at index:", recipientIndex);
    process.exit(1);
  }

  console.log(`📋 Generating preview for: [${recipient.id}] ${recipient.organizationName} (${recipient.email})`);

  const htmlRaw = fs.readFileSync(HTML_TEMPLATE_PATH, "utf8");
  const txtRaw = fs.readFileSync(TXT_TEMPLATE_PATH, "utf8");

  const baseUrl = process.env.CAMPAIGN_BASE_URL || "https://enalink.sa";
  const unsubscribeUrl = buildUnsubscribeUrl(recipient.email, baseUrl);
  const currentYear = new Date().getFullYear();

  const renderedHtml = htmlRaw
    .replace(/\{\{organizationName\}\}/g, recipient.organizationName)
    .replace(/\{\{unsubscribeUrl\}\}/g, unsubscribeUrl)
    .replace(/\{\{currentYear\}\}/g, currentYear)
    .replace(/\{\{campaignBaseUrl\}\}/g, baseUrl);

  const renderedTxt = txtRaw
    .replace(/\{\{organizationName\}\}/g, recipient.organizationName)
    .replace(/\{\{unsubscribeUrl\}\}/g, unsubscribeUrl)
    .replace(/\{\{currentYear\}\}/g, currentYear)
    .replace(/\{\{campaignBaseUrl\}\}/g, baseUrl);

  fs.writeFileSync(OUTPUT_HTML_PATH, renderedHtml, "utf8");

  const subject = `حلول إدارية ومحاسبية مرنة لدعم حوكمة ${recipient.organizationName}`;

  console.log("\n=======================================================");
  console.log("📩 EMAIL CAMPAIGN PREVIEW SUMMARY");
  console.log("=======================================================");
  console.log(`📌 Subject:      ${subject}`);
  console.log(`👤 Recipient:    ${recipient.organizationName} <${recipient.email}>`);
  console.log(`🌐 Public Source: ${recipient.sourceUrl}`);
  console.log(`🔗 Unsubscribe:  ${unsubscribeUrl}`);
  console.log("-------------------------------------------------------");
  console.log("📄 PLAIN-TEXT RENDER:");
  console.log("-------------------------------------------------------");
  console.log(renderedTxt);
  console.log("-------------------------------------------------------");
  console.log(`✅ Responsive HTML preview written to:`);
  console.log(`   ${OUTPUT_HTML_PATH}`);
  console.log("   (You can open this file in any web browser to view the email)");
  console.log("=======================================================\n");
}

runPreview();
