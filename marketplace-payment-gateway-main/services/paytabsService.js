const axios = require("axios");
const crypto = require("crypto");
require("dotenv").config();
const { safeAxiosRequest } = require("../utils/axiosWrapper");

const PAYTABS_SERVER_KEY = process.env.PAYTABS_SERVER_KEY;
const PROFILE_ID = process.env.PAYTABS_PROFILE_ID || process.env.PROFILE_ID;
const BASE_URL = "https://secure-egypt.paytabs.com/payment/request";
const PAYOUT_ENDPOINT =
  process.env.PAYTABS_PAYOUT_ENDPOINT ||
  "https://secure.paytabs.com/sandbox/payout";

const createPaymentRequest = async (paymentData) => {
  const {
    orderId,
    amount,
    description,
    buyerId,
    sellerId,
    buyerName,
    buyerEmail,
    buyerPhone,
  } = paymentData;

  const payload = {
    profile_id: parseInt(PROFILE_ID),
    tran_type: "sale",
    tran_class: "ecom",
    cart_id: orderId,
    cart_description: description || "Service Purchase",
    cart_currency: "EGP",
    cart_amount: parseFloat(amount),
    callback: `${process.env.BACKEND_URL}/api/paytabs-callback`,
    return: `${process.env.FRONTEND_URL}/payment-success`,
    hide_shipping: true,
    user_defined: {
      buyerId: buyerId,
      sellerId: sellerId,
    },
    customer_details: {
      name: buyerName || "Customer",
      email: buyerEmail || "customer@example.com",
      phone: buyerPhone || "0000000000",
      street: "NA",
      city: "NA",
      state: "NA",
      country: "EG",
      zip: "00000",
    },
  };

  try {
    const response = await axios.post(BASE_URL, payload, {
      headers: {
        Authorization: PAYTABS_SERVER_KEY,
        "Content-Type": "application/json",
      },
    });

    return response.data;
  } catch (error) {
    console.error(
      "PayTabs Request Error:",
      error.response ? error.response.data : error.message
    );
    throw new Error("Failed to initiate payment with PayTabs");
  }
};

const validateSignature = (data, signature) => {
  // PayTabs Signature Validation
  // 1. Filter out signature
  // 2. Sort keys
  // 3. Concatenate values
  // 4. Prepend Server Key
  // 5. Hash SHA256

  const orderedKeys = Object.keys(data)
    .filter(
      (key) =>
        key !== "signature" &&
        data[key] !== "" &&
        data[key] !== null &&
        data[key] !== undefined
    )
    .sort();

  let dataString = "";
  orderedKeys.forEach((key) => {
    dataString += data[key];
  });

  const stringToHash = PAYTABS_SERVER_KEY + dataString;
  const calculatedSignature = crypto
    .createHash("sha256")
    .update(stringToHash)
    .digest("hex");

  return calculatedSignature === signature;
};

/**
 * Create a payout request to PayTabs Sandbox API
 * @param {object} payoutData - Payout request data
 * @param {string} payoutData.withdrawId - Unique withdrawal reference
 * @param {string} payoutData.fullName - Seller full name
 * @param {string} payoutData.iban - Seller IBAN
 * @param {string} payoutData.bankName - Bank name
 * @param {string} payoutData.country - Country code (e.g., "EG")
 * @param {number} payoutData.amount - Payout amount in EGP
 * @returns {Promise<object>} PayTabs API response
 */
const createPayoutRequest = async (payoutData) => {
  const { withdrawId, fullName, iban, bankName, country, amount } = payoutData;

  if (!PAYTABS_SERVER_KEY || !PROFILE_ID) {
    throw new Error("PayTabs credentials are not configured");
  }

  // PayTabs Payout API payload
  const payload = {
    profile_id: parseInt(PROFILE_ID),
    tran_type: "payout",
    tran_class: "ecom",
    cart_id: withdrawId,
    cart_description: `Withdrawal payout for ${fullName}`,
    cart_currency: "EGP",
    cart_amount: parseFloat(amount),
    payout_details: {
      recipient_name: fullName,
      iban: iban.replace(/\s/g, "").toUpperCase(), // Remove spaces and uppercase
      bank_name: bankName,
      country: country.toUpperCase(),
    },
    user_defined: {
      withdrawId: withdrawId,
      payoutType: "seller_withdrawal",
    },
  };

  try {
    const response = await safeAxiosRequest({
      method: "POST",
      url: PAYOUT_ENDPOINT,
      headers: {
        Authorization: PAYTABS_SERVER_KEY,
        "Content-Type": "application/json",
      },
      data: payload,
      timeout: 30000, // 30 seconds
    });

    if (!response.success) {
      const errorMessage =
        response.error ||
        response.data?.message ||
        "PayTabs payout request failed";
      throw new Error(errorMessage);
    }

    return response.data;
  } catch (error) {
    console.error("PayTabs Payout Error:", {
      message: error.message,
      response: error.response?.data,
    });
    throw new Error(`Failed to process payout with PayTabs: ${error.message}`);
  }
};

module.exports = {
  createPaymentRequest,
  validateSignature,
  createPayoutRequest,
};
