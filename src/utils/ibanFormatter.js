/**
 * IBAN Formatter Utility
 * Formats IBAN input with spaces every 4 characters
 */

/**
 * Format IBAN string with spaces every 4 characters
 * @param {string} value - Raw IBAN input
 * @returns {string} - Formatted IBAN
 */
export const formatIBAN = (value) => {
  // Remove all non-alphanumeric characters
  const cleaned = value.replace(/[^A-Za-z0-9]/g, "").toUpperCase();

  // Add space every 4 characters
  return cleaned.replace(/(.{4})/g, "$1 ").trim();
};

/**
 * Validate IBAN format
 * Basic validation: should be alphanumeric, typically 15-34 characters
 * @param {string} iban - IBAN to validate
 * @returns {boolean} - True if valid format
 */
export const validateIBAN = (iban) => {
  // Remove spaces for validation
  const cleaned = iban.replace(/\s/g, "");

  // Strict validation for SA IBAN (Must start with SA and be 24 characters)
  if (!cleaned.startsWith("SA")) {
    return false;
  }

  if (cleaned.length !== 24) {
    return false;
  }

  // IBAN should be alphanumeric
  if (!/^[A-Z0-9]+$/.test(cleaned)) {
    return false;
  }

  return true;
};
