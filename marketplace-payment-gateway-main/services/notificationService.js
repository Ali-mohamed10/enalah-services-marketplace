/**
 * Notification service for creating seller and admin notifications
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
 * Create a notification in Supabase or Firestore
 * @param {object} notificationData - Notification data
 * @returns {Promise<string>} Notification ID
 */
const createNotification = async (notificationData) => {
  try {
    const notificationId = `notif_${Date.now()}_${Math.random()
      .toString(36)
      .substr(2, 9)}`;

    if (USE_SUPABASE) {
      const { getSupabaseAdmin } = require("../supabase");
      const supabase = getSupabaseAdmin();
      const { error } = await supabase.from("notifications").insert({
        id: notificationId,
        user_id: notificationData.userId || notificationData.user_id,
        role: notificationData.role || null,
        type: notificationData.type || null,
        title: notificationData.title || null,
        message: notificationData.message || null,
        read: false,
        service_id: notificationData.serviceId || notificationData.service_id || null,
        order_id: notificationData.orderId || notificationData.order_id || null,
        withdraw_id: notificationData.withdrawId || notificationData.withdraw_id || null,
        viewer_id: notificationData.viewerId || notificationData.viewer_id || null,
        link: notificationData.link || null,
        created_at: new Date().toISOString(),
      });

      if (error) {
        console.error("Supabase notification insert error:", error);
        throw error;
      }
      return notificationId;
    }

    if (db && admin) {
      const notificationRef = db.collection("notifications").doc(notificationId);
      await notificationRef.set({
        id: notificationId,
        ...notificationData,
        read: false,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      return notificationId;
    }

    return notificationId;
  } catch (error) {
    console.error("Failed to create notification:", error);
    throw new Error("Failed to create notification");
  }
};

/**
 * Create seller notification after successful payout
 * @param {string} sellerId - Seller user ID
 * @param {number} amount - Payout amount
 * @param {string} withdrawId - Withdrawal request ID
 * @returns {Promise<string>} Notification ID
 */
const createSellerPayoutNotification = async (sellerId, amount, withdrawId) => {
  const message = "تم تحويل مبلغ السحب إلى حسابك البنكي.";

  return await createNotification({
    userId: sellerId,
    type: "payout",
    amount: amount,
    withdrawId: withdrawId,
    message: message,
    title: "تم تنفيذ عملية السحب",
  });
};

/**
 * Create admin notification for payout
 * @param {string} adminId - Admin user ID (or use a constant admin ID)
 * @param {string} sellerId - Seller user ID
 * @param {number} amount - Payout amount
 * @param {string} withdrawId - Withdrawal request ID
 * @returns {Promise<string>} Notification ID
 */
const createAdminPayoutNotification = async (
  adminId,
  sellerId,
  amount,
  withdrawId
) => {
  const message = `تم تنفيذ عملية سحب رصيد للبائع بمبلغ ${amount} جنيه.`;

  return await createNotification({
    userId: adminId || "admin", // Default admin ID or use from env
    type: "payout_admin",
    amount: amount,
    sellerId: sellerId,
    withdrawId: withdrawId,
    message: message,
    title: "تنبيه: عملية سحب رصيد",
  });
};

module.exports = {
  createNotification,
  createSellerPayoutNotification,
  createAdminPayoutNotification,
};
