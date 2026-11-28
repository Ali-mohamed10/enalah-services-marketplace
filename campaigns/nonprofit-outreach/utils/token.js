const crypto = require("crypto");

/**
 * Get or derive a consistent secret key for signing tokens
 */
function getSecretKey() {
  return (
    process.env.UNSUBSCRIBE_SECRET_KEY ||
    process.env.RESEND_API_KEY ||
    "enalah-outreach-secure-salt-2026-saudi-npo"
  );
}

/**
 * Generate a secure HMAC-SHA256 token for an email address
 * @param {string} email 
 * @returns {string} 16-byte hex token
 */
function generateUnsubscribeToken(email) {
  const normalized = (email || "").trim().toLowerCase();
  const secret = getSecretKey();
  return crypto
    .createHmac("sha256", secret)
    .update(normalized)
    .digest("hex")
    .slice(0, 32); // 32 characters hex
}

/**
 * Validate that an unsubscribe token matches the email
 * @param {string} email 
 * @param {string} token 
 * @returns {boolean}
 */
function verifyUnsubscribeToken(email, token) {
  if (!email || !token) return false;
  const expected = generateUnsubscribeToken(email);
  try {
    return crypto.timingSafeEqual(
      Buffer.from(expected, "utf8"),
      Buffer.from(token, "utf8")
    );
  } catch {
    return false;
  }
}

/**
 * Build the full Unsubscribe URL
 * @param {string} email 
 * @param {string} baseUrl 
 * @returns {string}
 */
function buildUnsubscribeUrl(email, baseUrl = "https://enalink.sa") {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const token = generateUnsubscribeToken(email);
  const encodedEmail = encodeURIComponent(email.trim().toLowerCase());
  return `${cleanBase}/unsubscribe?email=${encodedEmail}&token=${token}&campaign=nonprofit_outreach_2026`;
}

module.exports = {
  generateUnsubscribeToken,
  verifyUnsubscribeToken,
  buildUnsubscribeUrl,
};
