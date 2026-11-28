const USE_SUPABASE = !!(
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
);

let db, admin;
if (!USE_SUPABASE) {
  const fs = require("../firestore");
  db = fs.db;
  admin = fs.admin;
}

/**
 * Check if a withdrawal request with the same withdrawId already exists
 * @param {string} withdrawId - Unique withdrawal request ID
 * @returns {Promise<{exists: boolean, data: object|null}>}
 */
const checkIdempotency = async (withdrawId) => {
  try {
    if (USE_SUPABASE) {
      const { getSupabaseAdmin } = require("../supabase");
      const supabase = getSupabaseAdmin();

      const { data, error } = await supabase
        .from("withdraw_requests")
        .select("*")
        .or(`id.eq.${withdrawId},withdraw_id.eq.${withdrawId}`)
        .maybeSingle();

      if (error && error.code !== "PGRST116") throw error;

      if (data) {
        return {
          exists: true,
          data: {
            id: data.id,
            status: data.status,
            ...data,
          },
        };
      }

      return {
        exists: false,
        data: null,
      };
    }

    const withdrawRef = db.collection("withdrawRequests").doc(withdrawId);
    const withdrawDoc = await withdrawRef.get();

    if (withdrawDoc.exists) {
      const data = withdrawDoc.data();
      return {
        exists: true,
        data: {
          id: withdrawDoc.id,
          ...data,
        },
      };
    }

    return {
      exists: false,
      data: null,
    };
  } catch (error) {
    console.error("Idempotency check error:", error);
    throw new Error("Failed to check idempotency");
  }
};

/**
 * Create a pending withdrawal request to lock the withdrawId
 * @param {string} withdrawId - Unique withdrawal request ID
 * @param {object} requestData - Initial request data
 * @returns {Promise<void>}
 */
const createPendingRequest = async (withdrawId, requestData) => {
  try {
    if (USE_SUPABASE) {
      const { getSupabaseAdmin } = require("../supabase");
      const supabase = getSupabaseAdmin();
      const now = new Date().toISOString();

      await supabase.from("withdraw_requests").upsert({
        id: withdrawId,
        withdraw_id: withdrawId,
        user_id: requestData.sellerId || null,
        seller_id: requestData.sellerId || null,
        amount: requestData.grossAmount || requestData.netAmount || 0,
        seller_bank_info: requestData.sellerBankInfo || {},
        status: "pending",
        created_at: now,
        updated_at: now,
      });
      return;
    }

    const withdrawRef = db.collection("withdrawRequests").doc(withdrawId);

    await withdrawRef.set(
      {
        withdrawId,
        status: "pending",
        ...requestData,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: false }
    ); // Use set with merge: false to prevent overwriting existing docs
  } catch (error) {
    console.error("Create pending request error:", error);
    throw new Error("Failed to create pending withdrawal request");
  }
};

module.exports = {
  checkIdempotency,
  createPendingRequest,
};
