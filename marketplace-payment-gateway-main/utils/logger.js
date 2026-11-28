/**
 * Logger utility for payout operations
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

/**
 * Create a payout log entry in Supabase or Firestore
 * @param {string} logId - Unique log ID
 * @param {object} logData - Log data to store
 * @returns {Promise<void>}
 */
const createPayoutLog = async (logId, logData) => {
  try {
    if (USE_SUPABASE) {
      const { getSupabaseAdmin } = require("../supabase");
      const supabase = getSupabaseAdmin();
      await supabase.from("payout_logs").insert({
        id: logId,
        payload: logData,
        created_at: new Date().toISOString(),
      });
      return;
    }

    if (db && admin) {
      const logRef = db.collection("payoutLogs").doc(logId);
      await logRef.set({
        logId,
        ...logData,
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
      });
    }
  } catch (error) {
    console.error("Failed to create payout log:", error);
    // Don't throw - logging failures shouldn't break the main flow
  }
};

/**
 * Log payout operation with different levels
 */
const logPayoutOperation = async (operation, data) => {
  const logId = `log_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  await createPayoutLog(logId, {
    operation,
    ...data,
  });

  // Also log to console for immediate debugging
  console.log(`[Payout ${operation}]`, JSON.stringify(data, null, 2));
};

module.exports = {
  createPayoutLog,
  logPayoutOperation,
};
