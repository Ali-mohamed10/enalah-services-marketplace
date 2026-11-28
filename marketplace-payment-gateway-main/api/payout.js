/**
 * Vercel Serverless Function: Automated Payout System
 * Endpoint: /api/payout
 *
 * This endpoint processes withdrawal requests and executes automatic payouts
 * through PayTabs Sandbox API with full validation, idempotency, and logging.
 */

const USE_SUPABASE = !!(
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
);

let db, admin;
if (!USE_SUPABASE) {
  try {
    const fs = require("../firestore");
    db = fs.db;
    admin = fs.admin;
  } catch (e) {
    // Firestore not initialized
  }
}

const paytabsService = require("../services/paytabsService");
const notificationService = require("../services/notificationService");
const {
  validatePayoutRequest,
  validateServerRequest,
} = require("../utils/validation");
const {
  checkIdempotency,
  createPendingRequest,
} = require("../utils/idempotency");
const { errorHandler, createError } = require("../utils/errorHandler");
const { logPayoutOperation } = require("../utils/logger");

// Platform fee percentage (10%)
const PLATFORM_FEE_PERCENTAGE = 0.1;

/**
 * Set CORS headers on response
 * @param {object} res - Express response object
 * @param {object} req - Express request object
 */
const setCORSHeaders = (res, req) => {
  const origin = req.headers.origin;
  const allowedOrigins = [
    process.env.FRONTEND_URL,
    "https://enalink.sa",
    "https://www.enalink.sa",
    "https://marketplace-be0c5.firebaseapp.com",
    "https://marketplace-be0c5.web.app",
    "http://localhost:3000",
    "http://localhost:5173",
  ].filter(Boolean);

  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Credentials", "true");
  }

  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, DELETE, OPTIONS"
  );
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept, Authorization, X-Server-Key"
  );
};

/**
 * Calculate platform fee and net payout amount
 * @param {number} amount - Gross withdrawal amount
 * @returns {object} { fee, netAmount }
 */
const calculatePlatformFee = (amount) => {
  const fee = amount * PLATFORM_FEE_PERCENTAGE;
  const netAmount = amount - fee;
  return {
    fee: parseFloat(fee.toFixed(2)),
    netAmount: parseFloat(netAmount.toFixed(2)),
  };
};

/**
 * Verify seller has sufficient wallet balance
 * @param {string} sellerId - Seller user ID
 * @param {number} requiredAmount - Amount needed for withdrawal
 * @returns {Promise<{hasBalance: boolean, currentBalance: number}>}
 */
const verifySellerBalance = async (sellerId, requiredAmount) => {
  try {
    if (USE_SUPABASE) {
      const { getSupabaseAdmin } = require("../supabase");
      const supabase = getSupabaseAdmin();
      const { data, error } = await supabase
        .from("profiles")
        .select("wallet_balance")
        .eq("id", sellerId)
        .maybeSingle();

      if (error) throw error;
      const currentBalance = data ? parseFloat(data.wallet_balance || 0) : 0;
      return {
        hasBalance: currentBalance >= requiredAmount,
        currentBalance: currentBalance,
      };
    }

    // Check both walletBalances collection (new) and users collection (legacy)
    const walletRef = db.collection("walletBalances").doc(sellerId);
    const walletDoc = await walletRef.get();

    let currentBalance = 0;

    if (walletDoc.exists) {
      const walletData = walletDoc.data();
      currentBalance = walletData.balance || 0;
    } else {
      // Fallback to users collection (legacy structure)
      const userRef = db.collection("users").doc(sellerId);
      const userDoc = await userRef.get();

      if (userDoc.exists) {
        const userData = userDoc.data();
        currentBalance = userData.wallet || 0;
      }
    }

    return {
      hasBalance: currentBalance >= requiredAmount,
      currentBalance: parseFloat(currentBalance),
    };
  } catch (error) {
    console.error("Balance verification error:", error);
    throw new Error("Failed to verify seller balance");
  }
};

/**
 * Update seller wallet balance after successful payout
 * @param {string} sellerId - Seller user ID
 * @param {number} amount - Amount to deduct
 * @returns {Promise<void>}
 */
const updateSellerWallet = async (sellerId, amount) => {
  try {
    if (USE_SUPABASE) {
      const { getSupabaseAdmin } = require("../supabase");
      const supabase = getSupabaseAdmin();
      const { data: prof, error: getErr } = await supabase
        .from("profiles")
        .select("wallet_balance")
        .eq("id", sellerId)
        .maybeSingle();

      if (getErr) throw getErr;
      const current = prof ? parseFloat(prof.wallet_balance || 0) : 0;
      const newBalance = Math.max(0, current - amount);

      const { error: updateErr } = await supabase
        .from("profiles")
        .update({
          wallet_balance: newBalance,
          updated_at: new Date().toISOString(),
        })
        .eq("id", sellerId);

      if (updateErr) throw updateErr;
      return;
    }

    // Try walletBalances collection first (new structure)
    const walletRef = db.collection("walletBalances").doc(sellerId);
    const walletDoc = await walletRef.get();

    if (walletDoc.exists) {
      await walletRef.update({
        balance: admin.firestore.FieldValue.increment(-amount),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    } else {
      // Fallback to users collection (legacy structure)
      const userRef = db.collection("users").doc(sellerId);
      await userRef.update({
        wallet: admin.firestore.FieldValue.increment(-amount),
      });
    }
  } catch (error) {
    console.error("Wallet update error:", error);
    throw new Error("Failed to update seller wallet");
  }
};

/**
 * Main payout handler
 */
module.exports = async (req, res) => {
  // Set CORS headers for all responses
  setCORSHeaders(res, req);

  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Max-Age", "86400"); // 24 hours
    return res.status(200).end();
  }

  // Only allow POST requests
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      error: {
        code: "METHOD_NOT_ALLOWED",
        message: "Only POST method is allowed",
      },
    });
  }

  try {
    // 1. Validate server-to-server request
    if (!validateServerRequest(req)) {
      return res.status(403).json({
        success: false,
        error: {
          code: "FORBIDDEN",
          message:
            "Direct client requests are not allowed. This endpoint requires server-to-server authentication.",
        },
      });
    }

    // 2. Validate request body
    const validation = validatePayoutRequest(req.body);
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Request validation failed",
          details: validation.errors,
        },
      });
    }

    const {
      withdrawId,
      sellerId,
      amount: grossAmount,
      sellerBankInfo,
    } = req.body;

    // 3. Check idempotency (prevent duplicate payouts)
    const idempotencyCheck = await checkIdempotency(withdrawId);
    if (idempotencyCheck.exists) {
      const existingRequest = idempotencyCheck.data;

      // If already approved, return success
      if (existingRequest.status === "approved") {
        return res.status(200).json({
          success: true,
          message: "Withdrawal request already processed",
          withdrawId,
          status: "approved",
          tranRef: existingRequest.tranRef,
        });
      }

      // If pending, return pending status
      if (existingRequest.status === "pending") {
        return res.status(202).json({
          success: true,
          message: "Withdrawal request is being processed",
          withdrawId,
          status: "pending",
        });
      }

      // If failed, allow retry
      if (existingRequest.status === "failed") {
        // Continue to process retry
      }
    }

    // 4. Calculate platform fee and net amount
    const { fee, netAmount } = calculatePlatformFee(grossAmount);

    // 5. Verify seller has sufficient balance (check gross amount before fee)
    const balanceCheck = await verifySellerBalance(sellerId, grossAmount);
    if (!balanceCheck.hasBalance) {
      await logPayoutOperation("balance_insufficient", {
        withdrawId,
        sellerId,
        requestedAmount: grossAmount,
        currentBalance: balanceCheck.currentBalance,
      });

      return res.status(400).json({
        success: false,
        error: {
          code: "INSUFFICIENT_BALANCE",
          message: "Seller does not have sufficient balance",
          currentBalance: balanceCheck.currentBalance,
          requestedAmount: grossAmount,
        },
      });
    }

    // 6. Create pending withdrawal request (lock the withdrawId)
    await createPendingRequest(withdrawId, {
      sellerId,
      grossAmount,
      platformFee: fee,
      netAmount,
      sellerBankInfo,
      status: "pending",
    });

    await logPayoutOperation("withdrawal_initiated", {
      withdrawId,
      sellerId,
      grossAmount,
      platformFee: fee,
      netAmount,
    });

    // 7. Process payout with PayTabs
    let payoutResult;
    let tranRef = null;

    try {
      payoutResult = await paytabsService.createPayoutRequest({
        withdrawId,
        fullName: sellerBankInfo.fullName,
        iban: sellerBankInfo.iban,
        bankName: sellerBankInfo.bankName,
        country: sellerBankInfo.country,
        amount: netAmount, // Pay out net amount after fee
      });

      tranRef =
        payoutResult.tranRef ||
        payoutResult.transaction_ref ||
        payoutResult.reference ||
        null;

      await logPayoutOperation("payout_success", {
        withdrawId,
        sellerId,
        tranRef,
        payoutResult,
      });
    } catch (payoutError) {
      if (USE_SUPABASE) {
        const { getSupabaseAdmin } = require("../supabase");
        const supabase = getSupabaseAdmin();
        await supabase
          .from("withdraw_requests")
          .update({
            status: "failed",
            updated_at: new Date().toISOString(),
          })
          .eq("id", withdrawId);
      } else if (db && admin) {
        // Update withdrawal request with failure status
        await db.collection("withdrawRequests").doc(withdrawId).update({
          status: "failed",
          error: payoutError.message,
          payoutError: payoutError.message,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      }

      await logPayoutOperation("payout_failed", {
        withdrawId,
        sellerId,
        error: payoutError.message,
      });

      return res.status(500).json({
        success: false,
        error: {
          code: "PAYOUT_FAILED",
          message: "Failed to process payout with PayTabs",
          details: payoutError.message,
        },
      });
    }

    // 8. Update withdrawal request to approved & deduct balance
    if (USE_SUPABASE) {
      const { getSupabaseAdmin } = require("../supabase");
      const supabase = getSupabaseAdmin();
      const { error: rpcErr } = await supabase.rpc(
        "approve_withdraw_request",
        { p_request_id: withdrawId }
      );

      if (rpcErr) {
        console.warn("RPC approve_withdraw_request warning, using fallback update:", rpcErr);
        await updateSellerWallet(sellerId, grossAmount);
        await supabase
          .from("withdraw_requests")
          .update({
            status: "approved",
            approved_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq("id", withdrawId);
      }
    } else if (db && admin) {
      // 8. Update withdrawal request to approved
      await db.collection("withdrawRequests").doc(withdrawId).update({
        status: "approved",
        approvedAt: admin.firestore.FieldValue.serverTimestamp(),
        tranRef: tranRef,
        payoutResponse: payoutResult,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      // 9. Deduct amount from seller wallet
      await updateSellerWallet(sellerId, grossAmount);
    }

    // 10. Create notifications
    try {
      await notificationService.createSellerPayoutNotification(
        sellerId,
        netAmount,
        withdrawId
      );

      const adminId = process.env.ADMIN_USER_ID || "admin";
      await notificationService.createAdminPayoutNotification(
        adminId,
        sellerId,
        netAmount,
        withdrawId
      );
    } catch (notificationError) {
      // Log but don't fail the payout
      console.error("Notification creation failed:", notificationError);
      await logPayoutOperation("notification_failed", {
        withdrawId,
        sellerId,
        error: notificationError.message,
      });
    }

    // 11. Create payout log
    await logPayoutOperation("payout_completed", {
      withdrawId,
      sellerId,
      grossAmount,
      platformFee: fee,
      netAmount,
      tranRef,
    });

    // 12. Return success response
    return res.status(200).json({
      success: true,
      message: "Payout processed successfully",
      data: {
        withdrawId,
        sellerId,
        grossAmount,
        platformFee: fee,
        netAmount,
        tranRef,
        status: "approved",
        approvedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error("Payout endpoint error:", error);
    const errorResponse = errorHandler(error, req, res);
    return res
      .status(errorResponse.statusCode)
      .json(JSON.parse(errorResponse.body));
  }
};
