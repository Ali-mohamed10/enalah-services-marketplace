const fs = require("fs");
const path = require("path");

const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

const UNSUBSCRIBED_FILE = path.resolve(__dirname, "../unsubscribed.json");

/**
 * Load local suppression / opt-out list
 */
function getSuppressionList() {
  try {
    if (fs.existsSync(UNSUBSCRIBED_FILE)) {
      const data = JSON.parse(fs.readFileSync(UNSUBSCRIBED_FILE, "utf8"));
      return new Set((data || []).map((e) => (typeof e === "string" ? e.toLowerCase().trim() : e.email?.toLowerCase().trim())).filter(Boolean));
    }
  } catch (err) {
    console.warn("Could not read unsubscribed.json, starting with empty set:", err.message);
  }
  return new Set();
}

/**
 * Validate a single recipient record
 * @param {Object} recipient 
 * @param {Set<string>} seenEmails 
 * @param {Set<string>} suppressionList 
 * @returns {{ valid: boolean, errors: string[], warnings: string[] }}
 */
function validateRecipient(recipient, seenEmails = new Set(), suppressionList = new Set()) {
  const errors = [];
  const warnings = [];

  if (!recipient) {
    return { valid: false, errors: ["السجل فارغ أو غير معرف"], warnings: [] };
  }

  // 1. Organization Name
  if (!recipient.organizationName || typeof recipient.organizationName !== "string" || !recipient.organizationName.trim()) {
    errors.push("اسم الجمعية/المنظمة مفقود أو غير صالح");
  }

  // 2. Email Syntax
  const email = (recipient.email || "").trim().toLowerCase();
  if (!email) {
    errors.push("البريد الإلكتروني مفقود");
  } else if (!EMAIL_REGEX.test(email)) {
    errors.push(`صيغة البريد الإلكتروني غير صالحة: ${email}`);
  }

  // 3. Duplicate check in current batch
  if (email) {
    if (seenEmails.has(email)) {
      errors.push(`بريد إلكتروني مكرر في نفس القائمة: ${email}`);
    } else {
      seenEmails.add(email);
    }
  }

  // 4. Opt-out / Suppression check
  if (email && suppressionList.has(email)) {
    errors.push(`البريد موجود في قائمة إلغاء الاشتراك (Opt-out Suppression List): ${email}`);
  }

  // 5. Domain Checks & Warnings
  if (email) {
    const domain = email.split("@")[1];
    if (domain === "gmail.com" || domain === "yahoo.com" || domain === "hotmail.com" || domain === "outlook.com") {
      warnings.push(`يستخدم مزود بريد مجاني (${domain}) بدلاً من نطاق رسمي مستقل`);
    }
    if (!domain.endsWith(".sa") && !domain.endsWith(".org") && !domain.endsWith(".com")) {
      warnings.push(`امتداد النطاق غير معتاد للمنظمات السعودية: ${domain}`);
    }
  }

  // 6. Source verification
  if (!recipient.sourceUrl) {
    warnings.push("رابط المصدر العام غير متوفر");
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Validate entire recipients list
 * @param {Array<Object>} recipients 
 * @returns {{ validCount: number, invalidCount: number, details: Array }}
 */
function validateRecipientsList(recipients) {
  const suppressionList = getSuppressionList();
  const seenEmails = new Set();
  const details = [];

  let validCount = 0;
  let invalidCount = 0;

  for (const recipient of recipients) {
    const result = validateRecipient(recipient, seenEmails, suppressionList);
    if (result.valid) {
      validCount++;
    } else {
      invalidCount++;
    }
    details.push({
      id: recipient.id,
      organizationName: recipient.organizationName,
      email: recipient.email,
      ...result,
    });
  }

  return {
    total: recipients.length,
    validCount,
    invalidCount,
    details,
  };
}

module.exports = {
  EMAIL_REGEX,
  getSuppressionList,
  validateRecipient,
  validateRecipientsList,
};
