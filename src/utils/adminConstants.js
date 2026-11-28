/**
 * Admin Configuration
 * List of email addresses that should have admin role
 */
export const ADMIN_EMAILS = [
  "messi01100665515@gmail.com",
  "alahlyandbarcelona@gmail.com",
  "info@admin-help.sa",
];

/**
 * Check if an email is an admin email
 * @param {string} email - Email address to check
 * @returns {boolean} - True if email is in admin list
 */
export const isAdminEmail = (email) => {
  if (!email) return false;
  return ADMIN_EMAILS.includes(email.toLowerCase().trim());
};
