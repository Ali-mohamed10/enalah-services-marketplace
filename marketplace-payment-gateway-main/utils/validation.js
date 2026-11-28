/**
 * Validation utilities for payout requests
 */

const validatePayoutRequest = (body) => {
  const errors = [];

  // Validate withdrawId
  if (
    !body.withdrawId ||
    typeof body.withdrawId !== "string" ||
    body.withdrawId.trim() === ""
  ) {
    errors.push("withdrawId is required and must be a non-empty string");
  }

  // Validate sellerId
  if (
    !body.sellerId ||
    typeof body.sellerId !== "string" ||
    body.sellerId.trim() === ""
  ) {
    errors.push("sellerId is required and must be a non-empty string");
  }

  // Validate amount
  if (body.amount === undefined || body.amount === null) {
    errors.push("amount is required");
  } else {
    const amount = parseFloat(body.amount);
    if (isNaN(amount) || amount <= 0) {
      errors.push("amount must be a positive number");
    }
    if (amount < 10) {
      errors.push("amount must be at least 10 EGP");
    }
  }

  // Validate sellerBankInfo
  if (!body.sellerBankInfo || typeof body.sellerBankInfo !== "object") {
    errors.push("sellerBankInfo is required and must be an object");
  } else {
    const { fullName, iban, bankName, country } = body.sellerBankInfo;

    if (!fullName || typeof fullName !== "string" || fullName.trim() === "") {
      errors.push(
        "sellerBankInfo.fullName is required and must be a non-empty string"
      );
    }

    if (!iban || typeof iban !== "string" || iban.trim() === "") {
      errors.push(
        "sellerBankInfo.iban is required and must be a non-empty string"
      );
    } else {
      // Basic IBAN validation (should start with country code and be alphanumeric)
      const ibanRegex = /^[A-Z]{2}[0-9A-Z]+$/;
      if (!ibanRegex.test(iban.toUpperCase().replace(/\s/g, ""))) {
        errors.push("sellerBankInfo.iban format is invalid");
      }
    }

    if (!bankName || typeof bankName !== "string" || bankName.trim() === "") {
      errors.push(
        "sellerBankInfo.bankName is required and must be a non-empty string"
      );
    }

    if (!country || typeof country !== "string" || country.trim() === "") {
      errors.push(
        "sellerBankInfo.country is required and must be a non-empty string"
      );
    } else if (country.length !== 2) {
      errors.push(
        "sellerBankInfo.country must be a 2-letter country code (e.g., EG)"
      );
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

const validateServerRequest = (req) => {
  // Check for server-to-server indicators
  const serverKey = req.headers["x-server-key"] || req.headers["authorization"];
  const authToken = req.headers["authorization"]?.replace("Bearer ", "") || 
                    req.headers["x-auth-token"];
  const userAgent = req.headers["user-agent"] || "";
  const origin = req.headers.origin || "";

  // Allow if server key is present (you should set this in your environment)
  if (serverKey && serverKey === process.env.SERVER_SECRET_KEY) {
    return true;
  }

  // Allow requests from allowed origins (for frontend requests)
  const allowedOrigins = [
    process.env.FRONTEND_URL,
    "https://marketplace-be0c5.firebaseapp.com",
    "https://marketplace-be0c5.web.app",
    "http://localhost:3000",
    "http://localhost:5173",
  ].filter(Boolean);

  if (origin && allowedOrigins.includes(origin)) {
    // Allow frontend requests from allowed origins
    // You can add additional auth checks here if needed
    return true;
  }

  // Allow if Firebase Auth token is present (for authenticated frontend requests)
  if (authToken && authToken.length > 0) {
    // Basic validation - in production, verify the token with Firebase Admin
    return true;
  }

  // Block common browser user agents without auth or allowed origin
  const browserPatterns = [
    /Mozilla/i,
    /Chrome/i,
    /Safari/i,
    /Firefox/i,
    /Edge/i,
    /Opera/i,
  ];

  const isBrowser = browserPatterns.some((pattern) => pattern.test(userAgent));

  // Allow programmatic requests (no user agent or custom user agent)
  if (!isBrowser) {
    return true;
  }

  // For browser requests from unknown origins, require authentication
  return !!authToken || !!serverKey;
};

module.exports = {
  validatePayoutRequest,
  validateServerRequest,
};
