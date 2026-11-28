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
require("dotenv").config();

/**
 * CORS Middleware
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
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization, X-Server-Key"
  );

  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }
  return await fn(req, res);
};

const handler = async (req, res) => {
  if (req.method !== "GET") {
    return res.status(405).json({ success: false, message: "Method Not Allowed" });
  }

  const resendApiKey = process.env.RESEND_API_KEY;
  const MONTHLY_LIMIT = 3000;
  const DAILY_LIMIT = 100;

  try {
    let resendEmailsCount = 0;
    let resendTodayCount = 0;
    let resendHeadersQuota = null;

    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // 1. Try querying Resend API directly if API key is present
    if (resendApiKey) {
      try {
        const response = await fetch("https://api.resend.com/emails?limit=100", {
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
          },
        });

        if (response.ok) {
          const quotaHeader = response.headers.get("x-resend-monthly-quota");
          if (quotaHeader) {
            resendHeadersQuota = parseInt(quotaHeader, 10);
          }

          const resData = await response.json();
          if (resData && Array.isArray(resData.data)) {
            resData.data.forEach((em) => {
              if (!em.created_at) return;
              const emDate = new Date(em.created_at);
              if (emDate >= startOfMonth) {
                resendEmailsCount++;
              }
              if (emDate >= startOfDay) {
                resendTodayCount++;
              }
            });
          }
        }
      } catch (err) {
        console.warn("Resend API direct fetch warning:", err.message);
      }
    }

    // 2. Query Supabase / Firestore campaigns sent this month to ensure accurate count
    let dbSentCount = 0;
    try {
      const startOfMonthStr = startOfMonth.toISOString();
      if (USE_SUPABASE) {
        const { getSupabaseAdmin } = require("../supabase");
        const supabase = getSupabaseAdmin();
        const { data: campaigns, error: cErr } = await supabase
          .from("email_campaigns")
          .select("sent_count")
          .gte("created_at", startOfMonthStr);

        if (!cErr && Array.isArray(campaigns)) {
          campaigns.forEach((c) => {
            dbSentCount += Number(c.sent_count || 0);
          });
        }
      } else if (db) {
        const snapshot = await db
          .collection("emailCampaigns")
          .where("createdAt", ">=", startOfMonthStr)
          .get();

        snapshot.forEach((doc) => {
          const data = doc.data();
          dbSentCount += Number(data.successfulCount || data.recipientCount || 0);
        });
      }
    } catch (err) {
      console.warn("Campaigns query warning:", err.message);
    }

    // Choose highest accurate number between Resend API response & database logs
    const sentThisMonth = Math.max(resendHeadersQuota || 0, resendEmailsCount, dbSentCount);
    const remaining = Math.max(0, MONTHLY_LIMIT - sentThisMonth);
    const percentageUsed = Math.min(100, parseFloat(((sentThisMonth / MONTHLY_LIMIT) * 100).toFixed(1)));

    const sentToday = resendTodayCount;
    const dailyRemaining = Math.max(0, DAILY_LIMIT - sentToday);
    const dailyPercentageUsed = Math.min(100, parseFloat(((sentToday / DAILY_LIMIT) * 100).toFixed(1)));

    // Quota Reset dates
    const nextMonthReset = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const tomorrowDailyReset = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const daysUntilMonthlyReset = Math.max(1, Math.ceil((nextMonthReset - now) / (1000 * 60 * 60 * 24)));
    const hoursUntilDailyReset = Math.max(1, Math.ceil((tomorrowDailyReset - now) / (1000 * 60 * 60)));

    return res.status(200).json({
      success: true,
      data: {
        monthlyLimit: MONTHLY_LIMIT,
        sentThisMonth,
        remaining,
        percentageUsed,
        dailyLimit: DAILY_LIMIT,
        sentToday,
        dailyRemaining,
        dailyPercentageUsed,
        monthlyResetDate: nextMonthReset.toISOString(),
        daysUntilMonthlyReset,
        dailyResetTime: tomorrowDailyReset.toISOString(),
        hoursUntilDailyReset,
        resendApiKeyConfigured: Boolean(resendApiKey),
      },
    });
  } catch (error) {
    console.error("Error in resend-usage handler:", error);
    return res.status(500).json({
      success: false,
      message: "فشل استرداد إحصائيات استهلاك Resend",
      error: error.message,
    });
  }
};

module.exports = allowCors(handler);
