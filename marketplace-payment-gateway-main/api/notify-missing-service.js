const USE_SUPABASE = !!(
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
);

let db;
if (!USE_SUPABASE) {
  try {
    const fs = require("../firestore");
    db = fs.db;
  } catch (e) {
    // Firestore not initialized
  }
}

const { sendMissingServiceEmail } = require("../utils/resendEmail");

/**
 * CORS Middleware for Vercel Serverless Functions
 */
const allowCors = (fn) => async (req, res) => {
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET,OPTIONS,PATCH,DELETE,POST,PUT"
  );
  res.setHeader(
    "Access-Control-Allow-Headers",
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization"
  );

  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }
  return await fn(req, res);
};

/**
 * Delay utility
 * @param {number} ms - Milliseconds to wait
 */
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Main handler: Fetch all sellers from database and send email notifications via Resend
 */
const handler = async (req, res) => {
  if (req.method !== "POST") {
    return res
      .status(405)
      .json({ success: false, message: "Method Not Allowed" });
  }

  try {
    const { content, fullName, userId } = req.body;

    // 1. Validate inputs
    if (!content || !fullName) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields: content, fullName",
      });
    }

    // 2. Fetch all sellers
    const sellers = [];
    if (USE_SUPABASE) {
      console.log("Fetching sellers from Supabase...");
      const { getSupabaseAdmin } = require("../supabase");
      const supabase = getSupabaseAdmin();
      const { data: users, error } = await supabase
        .from("profiles")
        .select("id, email, full_name")
        .eq("user_type", "seller");

      if (error) throw error;
      (users || []).forEach((u) => {
        if (u.email && u.id !== userId) {
          sellers.push({
            id: u.id,
            email: u.email,
            fullName: u.full_name || "مستخدم",
          });
        }
      });
    } else if (db) {
      console.log("Fetching sellers from Firestore...");
      const usersSnapshot = await db
        .collection("users")
        .where("userType", "==", "seller")
        .get();

      usersSnapshot.forEach((doc) => {
        const data = doc.data();
        if (data.email && doc.id !== userId) {
          sellers.push({
            id: doc.id,
            email: data.email,
            fullName: data.fullName || "مستخدم",
          });
        }
      });
    }

    console.log(`Found ${sellers.length} sellers to notify.`);

    if (sellers.length === 0) {
      return res.status(200).json({
        success: true,
        sentCount: 0,
        failedCount: 0,
        message: "No sellers found to notify.",
      });
    }

    // 3. Send emails in batches of 5 with 1-second delay between batches (Resend rate limit is high)
    const BATCH_SIZE = 5;
    const BATCH_DELAY_MS = 1000;
    let sentCount = 0;
    let failedCount = 0;

    for (let i = 0; i < sellers.length; i += BATCH_SIZE) {
      const batch = sellers.slice(i, i + BATCH_SIZE);

      const results = await Promise.allSettled(
        batch.map((seller) =>
          sendMissingServiceEmail({
            to: seller.email,
            sellerName: seller.fullName,
            buyerName: fullName,
            serviceContent: content,
          })
        )
      );

      results.forEach((result, idx) => {
        if (result.status === "fulfilled") {
          sentCount++;
          console.log(`✓ [Resend] Sent to ${batch[idx].email}`);
        } else {
          failedCount++;
          console.error(`✗ [Resend] Failed for ${batch[idx].email}:`, result.reason?.message || result.reason);
        }
      });

      if (i + BATCH_SIZE < sellers.length) {
        await delay(BATCH_DELAY_MS);
      }
    }

    console.log(`Notification summary: ${sentCount} sent, ${failedCount} failed.`);

    return res.status(200).json({
      success: true,
      sentCount,
      failedCount,
      totalSellers: sellers.length,
    });
  } catch (error) {
    console.error("Critical error in notify-missing-service:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};

module.exports = allowCors(handler);
