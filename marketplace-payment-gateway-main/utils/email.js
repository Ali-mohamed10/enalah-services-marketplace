const { sendAccountVerificationEmail, sendPasswordResetEmail } = require("./resendEmail");

/**
 * Send verification email to user via Resend
 * @param {string} to - Recipient email
 * @param {string} verificationLink - The complete verification URL
 * @param {string} toName - User's name
 */
const sendVerificationEmail = async (to, verificationLink, toName = "مستخدم") => {
  return sendAccountVerificationEmail({ to, verificationLink, toName });
};

module.exports = {
  sendVerificationEmail,
  sendPasswordResetEmail,
};
