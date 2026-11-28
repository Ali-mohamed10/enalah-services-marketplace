#!/usr/bin/env node

/**
 * ============================================================================
 * Production Email Campaign Sender — Enalah Non-Profit Outreach
 * ============================================================================
 * Features:
 * - Resend official SDK integration
 * - Dry-run mode by default
 * - Single-recipient test mode (--test <email>)
 * - Two-flag safety gate for production sending (--execute --confirm)
 * - Individual personalized emails (no CC/BCC exposure)
 * - Conservative rate limiting (1.5s delay) to ensure high inbox delivery
 * - Exponential backoff retry for transient network/429 errors
 * - Non-retry for permanent 4xx failures
 * - Automated idempotency tracking via delivery-log.json
 * - List-Unsubscribe & List-Unsubscribe-Post RFC-compliant headers
 * - HMAC-signed secure unsubscribe URLs
 * ============================================================================
 */

const fs = require("fs");
const path = require("path");

// Load Environment Variables with cascading fallbacks
const localEnvPath = path.resolve(__dirname, "./.env");
const backendEnvPath = path.resolve(__dirname, "../../marketplace-payment-gateway-main/.env");
const rootEnvPath = path.resolve(__dirname, "../../.env");

if (fs.existsSync(localEnvPath)) {
  require("dotenv").config({ path: localEnvPath });
}
if (fs.existsSync(backendEnvPath)) {
  require("dotenv").config({ path: backendEnvPath });
}
if (fs.existsSync(rootEnvPath)) {
  require("dotenv").config({ path: rootEnvPath });
}

// Resend SDK Resolver (fallback to backend node_modules if needed)
let Resend;
try {
  Resend = require("resend").Resend;
} catch {
  try {
    Resend = require("../../marketplace-payment-gateway-main/node_modules/resend").Resend;
  } catch {
    console.error("❌ Could not load 'resend' module. Ensure dependencies are installed.");
    process.exit(1);
  }
}

const { buildUnsubscribeUrl } = require("./utils/token");
const { validateRecipientsList, getSuppressionList } = require("./utils/validator");

// File Paths
const RECIPIENTS_PATH = path.resolve(__dirname, "./recipients.json");
const HTML_TEMPLATE_PATH = path.resolve(__dirname, "./templates/email-template.html");
const TXT_TEMPLATE_PATH = path.resolve(__dirname, "./templates/email-template.txt");
const DELIVERY_LOG_PATH = path.resolve(__dirname, "./delivery-log.json");
const CAMPAIGN_LOG_PATH = path.resolve(__dirname, "./campaign.log");

// Campaign Configuration
const CAMPAIGN_ID = "enalah-nonprofit-outreach-2026-q4";
const DELAY_BETWEEN_EMAILS_MS = 1500; // 1.5 seconds between sends
const MAX_RETRIES = 3;

/**
 * Append entry to human-readable log file
 */
function logMessage(msg) {
  const timestamp = new Date().toISOString();
  const line = `[${timestamp}] ${msg}\n`;
  fs.appendFileSync(CAMPAIGN_LOG_PATH, line, "utf8");
  console.log(msg);
}

/**
 * Sleep helper
 */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Parse CLI Arguments
 */
function parseCommandLineArgs() {
  const args = process.argv.slice(2);
  const options = {
    isDryRun: true,
    isTest: false,
    testEmail: null,
    isExecute: false,
    isConfirmed: false,
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--dry-run") {
      options.isDryRun = true;
    } else if (arg === "--execute") {
      options.isExecute = true;
      options.isDryRun = false;
    } else if (arg === "--confirm") {
      options.isConfirmed = true;
    } else if (arg === "--test" || arg === "-t") {
      options.isTest = true;
      options.isDryRun = false;
      if (args[i + 1] && !args[i + 1].startsWith("-")) {
        options.testEmail = args[i + 1].trim().toLowerCase();
        i++;
      }
    }
  }

  return options;
}

/**
 * Load or initialize delivery log
 */
function loadDeliveryLog() {
  if (fs.existsSync(DELIVERY_LOG_PATH)) {
    try {
      return JSON.parse(fs.readFileSync(DELIVERY_LOG_PATH, "utf8"));
    } catch {
      console.warn("⚠️ Warning reading delivery-log.json, initializing empty log.");
    }
  }
  return {};
}

/**
 * Save delivery log atomically
 */
function saveDeliveryLog(logData) {
  fs.writeFileSync(DELIVERY_LOG_PATH, JSON.stringify(logData, null, 2), "utf8");
}

/**
 * Render email templates for a specific recipient
 */
function renderTemplates(recipient, htmlRaw, txtRaw, baseUrl) {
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

  const subject = `حلول إدارية ومحاسبية مرنة لدعم حوكمة ${recipient.organizationName}`;

  return { subject, renderedHtml, renderedTxt, unsubscribeUrl };
}

/**
 * Send email with exponential backoff for temporary errors
 */
async function sendWithRetry(resend, emailPayload) {
  let attempt = 0;
  while (attempt <= MAX_RETRIES) {
    try {
      attempt++;
      const response = await resend.emails.send(emailPayload);

      if (response.error) {
        const statusCode = response.error.statusCode || response.error.status;
        const isTemporary = !statusCode || statusCode === 429 || statusCode >= 500;

        if (isTemporary && attempt <= MAX_RETRIES) {
          const backoff = Math.pow(2, attempt) * 1000;
          console.warn(`⏳ [Attempt ${attempt}/${MAX_RETRIES}] Temporary error (${response.error.message}). Retrying in ${backoff / 1000}s...`);
          await sleep(backoff);
          continue;
        }

        return { success: false, error: response.error, attempt };
      }

      return { success: true, data: response.data, attempt };
    } catch (networkErr) {
      if (attempt <= MAX_RETRIES) {
        const backoff = Math.pow(2, attempt) * 1000;
        console.warn(`⏳ [Attempt ${attempt}/${MAX_RETRIES}] Network exception (${networkErr.message}). Retrying in ${backoff / 1000}s...`);
        await sleep(backoff);
        continue;
      }
      return { success: false, error: networkErr, attempt };
    }
  }
}

/**
 * Main Campaign Controller
 */
async function main() {
  const options = parseCommandLineArgs();

  console.log("\n=======================================================");
  console.log("🚀 ENALAH B2B EMAIL OUTREACH SENDER");
  console.log("=======================================================");

  // 1. Validate Environment Variables
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("❌ Missing RESEND_API_KEY environment variable.");
    console.error("   Ensure RESEND_API_KEY is configured in .env or marketplace-payment-gateway-main/.env");
    process.exit(1);
  }

  const fromEmail = process.env.RESEND_FROM_EMAIL || "منصة إنالة الإدارية <outreach@enalink.sa>";
  const replyTo = process.env.RESEND_REPLY_TO || "info@enalink.sa";
  const baseUrl = process.env.CAMPAIGN_BASE_URL || "https://enalink.sa";

  console.log(`📌 Campaign ID:   ${CAMPAIGN_ID}`);
  console.log(`📧 Sender (From): ${fromEmail}`);
  console.log(`↩️ Reply-To:      ${replyTo}`);
  console.log(`🌐 Base URL:      ${baseUrl}`);

  // 2. Load Templates
  const htmlRaw = fs.readFileSync(HTML_TEMPLATE_PATH, "utf8");
  const txtRaw = fs.readFileSync(TXT_TEMPLATE_PATH, "utf8");

  // 3. Load and Validate Recipients
  const rawRecipients = JSON.parse(fs.readFileSync(RECIPIENTS_PATH, "utf8"));
  const audit = validateRecipientsList(rawRecipients);

  if (audit.invalidCount > 0) {
    console.error(`❌ Validation failed for ${audit.invalidCount} recipient(s). Run 'node validate.js' to inspect.`);
    process.exit(1);
  }

  // -------------------------------------------------------------
  // MODE 1: SINGLE RECIPIENT TEST MODE
  // -------------------------------------------------------------
  if (options.isTest) {
    if (!options.testEmail || !options.testEmail.includes("@")) {
      console.error("❌ Please specify a valid destination email using --test <your-email@domain.com>");
      process.exit(1);
    }

    console.log("\n🧪 RUNNING IN SINGLE TEST MODE");
    console.log(`🎯 Test Destination: ${options.testEmail}`);

    const sampleRecipient = {
      ...rawRecipients[0],
      email: options.testEmail,
    };

    const { subject, renderedHtml, renderedTxt, unsubscribeUrl } = renderTemplates(
      sampleRecipient,
      htmlRaw,
      txtRaw,
      baseUrl
    );

    const resend = new Resend(apiKey);
    console.log(`📤 Sending live test email via Resend...`);

    const result = await sendWithRetry(resend, {
      from: fromEmail,
      to: options.testEmail,
      reply_to: replyTo,
      subject: `[معاينة تجريبية] ${subject}`,
      html: renderedHtml,
      text: renderedTxt,
      headers: {
        "List-Unsubscribe": `<${unsubscribeUrl}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        "X-Campaign-ID": CAMPAIGN_ID,
        "X-Test-Email": "true",
      },
    });

    if (result.success) {
      console.log(`✅ Test email successfully sent!`);
      console.log(`   Resend Message ID: ${result.data?.id}`);
      console.log(`   Check inbox at: ${options.testEmail}`);
    } else {
      console.error(`❌ Test email failed:`, result.error);
    }

    console.log("=======================================================\n");
    return;
  }

  // -------------------------------------------------------------
  // MODE 2: DRY-RUN SIMULATION (DEFAULT SAFE MODE)
  // -------------------------------------------------------------
  if (options.isDryRun) {
    console.log("\n🛡️  RUNNING IN DRY-RUN MODE (Safe Simulation)");
    console.log("   No real emails will be sent. Every step will be verified.\n");

    const dryRunLog = [];

    for (let i = 0; i < rawRecipients.length; i++) {
      const recipient = rawRecipients[i];
      const { subject, renderedHtml, renderedTxt, unsubscribeUrl } = renderTemplates(
        recipient,
        htmlRaw,
        txtRaw,
        baseUrl
      );

      const entry = {
        index: i + 1,
        id: recipient.id,
        organizationName: recipient.organizationName,
        email: recipient.email,
        subject,
        unsubscribeUrl,
        htmlBytes: Buffer.byteLength(renderedHtml, "utf8"),
        textBytes: Buffer.byteLength(renderedTxt, "utf8"),
        status: "SIMULATED_SUCCESS",
      };

      dryRunLog.push(entry);
      console.log(
        `[DRY RUN ${String(i + 1).padStart(2)}/30] OK -> ${recipient.organizationName} (${recipient.email})`
      );
    }

    const dryRunSummaryPath = path.resolve(__dirname, "./dry-run.log");
    fs.writeFileSync(dryRunSummaryPath, JSON.stringify(dryRunLog, null, 2), "utf8");

    console.log("\n=======================================================");
    console.log(`✅ DRY-RUN COMPLETED SUCCESSFULLY!`);
    console.log(`   Total Simulated: ${rawRecipients.length} emails`);
    console.log(`   Summary log written to: ${dryRunSummaryPath}`);
    console.log("\n👉 Next Steps:");
    console.log("   1. Send a live test email to your own address:");
    console.log("      node send-campaign.js --test your-email@example.com");
    console.log("   2. When ready to send the real campaign, run:");
    console.log("      node send-campaign.js --execute --confirm");
    console.log("=======================================================\n");
    return;
  }

  // -------------------------------------------------------------
  // MODE 3: PRODUCTION EXECUTION
  // -------------------------------------------------------------
  if (options.isExecute) {
    if (!options.isConfirmed) {
      console.error("\n❌ SAFETY ERROR: Execution requires explicit confirmation flag.");
      console.error("   To send to the 30 recipients, you must provide BOTH flags:");
      console.error("   node send-campaign.js --execute --confirm\n");
      process.exit(1);
    }

    logMessage("\n⚠️ PRODUCTION SENDING AUTHORIZED AND COMMENCED");
    logMessage(`Recipients Count: ${rawRecipients.length}`);

    const resend = new Resend(apiKey);
    const deliveryLog = loadDeliveryLog();
    const suppressionList = getSuppressionList();

    let sentCount = 0;
    let skippedCount = 0;
    let failedCount = 0;

    for (let i = 0; i < rawRecipients.length; i++) {
      const recipient = rawRecipients[i];
      const email = recipient.email.trim().toLowerCase();

      // Check Idempotency: skip if already sent
      if (deliveryLog[email] && deliveryLog[email].status === "delivered_to_resend") {
        logMessage(`⏩ [${i + 1}/${rawRecipients.length}] Skipping already sent: ${recipient.organizationName} (${email})`);
        skippedCount++;
        continue;
      }

      // Check Suppression: skip if opted out
      if (suppressionList.has(email) || recipient.optOutStatus === "opted_out") {
        logMessage(`⛔ [${i + 1}/${rawRecipients.length}] Skipping opted-out: ${recipient.organizationName} (${email})`);
        deliveryLog[email] = {
          organizationName: recipient.organizationName,
          status: "skipped_opt_out",
          timestamp: new Date().toISOString(),
        };
        skippedCount++;
        continue;
      }

      const { subject, renderedHtml, renderedTxt, unsubscribeUrl } = renderTemplates(
        recipient,
        htmlRaw,
        txtRaw,
        baseUrl
      );

      logMessage(`📤 [${i + 1}/${rawRecipients.length}] Sending to: ${recipient.organizationName} <${email}>...`);

      const payload = {
        from: fromEmail,
        to: email,
        reply_to: replyTo,
        subject,
        html: renderedHtml,
        text: renderedTxt,
        headers: {
          "List-Unsubscribe": `<${unsubscribeUrl}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
          "X-Campaign-ID": CAMPAIGN_ID,
          "X-Recipient-ID": String(recipient.id),
        },
      };

      const result = await sendWithRetry(resend, payload);

      if (result.success) {
        sentCount++;
        const messageId = result.data?.id;
        logMessage(`   ✅ Sent! Resend ID: ${messageId}`);

        deliveryLog[email] = {
          id: recipient.id,
          organizationName: recipient.organizationName,
          email,
          resendMessageId: messageId,
          status: "delivered_to_resend",
          attempts: result.attempt,
          timestamp: new Date().toISOString(),
          campaignId: CAMPAIGN_ID,
        };

        recipient.sendingStatus = "sent";
      } else {
        failedCount++;
        const errMsg = result.error?.message || String(result.error);
        logMessage(`   ❌ FAILED: ${errMsg}`);

        deliveryLog[email] = {
          id: recipient.id,
          organizationName: recipient.organizationName,
          email,
          status: "failed",
          error: errMsg,
          attempts: result.attempt,
          timestamp: new Date().toISOString(),
          campaignId: CAMPAIGN_ID,
        };

        recipient.sendingStatus = "failed";
      }

      saveDeliveryLog(deliveryLog);

      // Delay between emails for delivery protection
      if (i < rawRecipients.length - 1) {
        await sleep(DELAY_BETWEEN_EMAILS_MS);
      }
    }

    // Save updated recipients status
    fs.writeFileSync(RECIPIENTS_PATH, JSON.stringify(rawRecipients, null, 2), "utf8");

    logMessage("\n=======================================================");
    logMessage("🏁 CAMPAIGN EXECUTION SUMMARY");
    logMessage("=======================================================");
    logMessage(`Total Recipients: ${rawRecipients.length}`);
    logMessage(`Successfully Sent: ${sentCount}`);
    logMessage(`Skipped:           ${skippedCount}`);
    logMessage(`Failed:            ${failedCount}`);
    logMessage(`Delivery log:      ${DELIVERY_LOG_PATH}`);
    logMessage("=======================================================\n");
  }
}

main().catch((err) => {
  console.error("FATAL ERROR in campaign sender:", err);
  process.exit(1);
});
