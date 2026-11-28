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

const {
  sendSpecialOfferEmail,
  sendSellerBoostEmail,
  sendReengagementEmail,
  sendCustomBroadcastEmail,
} = require("../utils/campaignTemplates");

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
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization, X-Server-Key"
  );

  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }
  return await fn(req, res);
};

// Helper delay to respect email sending rate limits
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const handler = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ success: false, message: "Method Not Allowed" });
  }

  try {
    const {
      template = "special_offer",
      targetAudience = "test",
      testEmail,
      discountCode = "WELCOME30",
      discountPercentage = 30,
      customTitle,
      customMessage,
      targetUrl = "https://enalink.sa",
      buttonText = "زيارة المنصة",
      campaignName = "حملة تنشيط المستخدمين",
    } = req.body || {};

    let recipients = [];

    // 1. Determine recipients
    if (targetAudience === "test") {
      if (!testEmail || !testEmail.includes("@")) {
        return res.status(400).json({
          success: false,
          message: "يرجى تحديد بريد إلكتروني صحيح للاختبار (testEmail)",
        });
      }
      recipients = [{ email: testEmail.trim().toLowerCase(), fullName: "مستخدم تجريبي" }];
    } else if (USE_SUPABASE) {
      const { getSupabaseAdmin } = require("../supabase");
      const supabase = getSupabaseAdmin();
      let query = supabase.from("profiles").select("id, email, full_name, username, user_type");

      if (targetAudience === "buyers") {
        query = query.eq("user_type", "buyer");
      } else if (targetAudience === "sellers") {
        query = query.eq("user_type", "seller");
      }

      const { data: users, error: qErr } = await query;
      if (qErr) throw qErr;

      const emailSet = new Set();
      (users || []).forEach((u) => {
        const userEmail = (u.email || "").trim().toLowerCase();
        if (userEmail && userEmail.includes("@") && !emailSet.has(userEmail)) {
          emailSet.add(userEmail);
          recipients.push({
            id: u.id,
            email: userEmail,
            fullName: u.full_name || u.username || "عزيزنا العميل",
            userType: u.user_type || "buyer",
          });
        }
      });
    } else if (db) {
      let queryRef = db.collection("users");

      if (targetAudience === "buyers") {
        // Query buyers
        queryRef = queryRef.where("userType", "==", "buyer");
      } else if (targetAudience === "sellers") {
        // Query sellers
        queryRef = queryRef.where("userType", "==", "seller");
      }

      const snapshot = await queryRef.get();
      const emailSet = new Set();

      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const userEmail = (data.email || "").trim().toLowerCase();
        if (userEmail && userEmail.includes("@") && !emailSet.has(userEmail)) {
          emailSet.add(userEmail);
          recipients.push({
            id: docSnap.id,
            email: userEmail,
            fullName: data.fullName || data.username || "عزيزنا العميل",
            userType: data.userType || "buyer",
          });
        }
      });
    }

    if (recipients.length === 0) {
      return res.status(400).json({
        success: false,
        message: "لم يتم العثور على أي مستخدمين تنطبق عليهم شروط الاستهداف",
      });
    }

    // Safety limit: max 500 recipients per single call
    if (recipients.length > 500) {
      recipients = recipients.slice(0, 500);
    }

    // 2. Send emails in sequence / small chunks
    let sentCount = 0;
    let failedCount = 0;
    const errors = [];

    for (const recipient of recipients) {
      try {
        if (template === "special_offer") {
          await sendSpecialOfferEmail({
            to: recipient.email,
            toName: recipient.fullName,
            discountCode,
            discountPercentage: Number(discountPercentage) || 30,
            customTitle,
            customMessage,
            targetUrl,
          });
        } else if (template === "boost_sales") {
          await sendSellerBoostEmail({
            to: recipient.email,
            sellerName: recipient.fullName,
            customTitle,
            customMessage,
            targetUrl,
          });
        } else if (template === "welcome_back") {
          await sendReengagementEmail({
            to: recipient.email,
            toName: recipient.fullName,
            customTitle,
            customMessage,
            targetUrl,
          });
        } else {
          await sendCustomBroadcastEmail({
            to: recipient.email,
            toName: recipient.fullName,
            subject: customTitle,
            contentText: customMessage,
            buttonText,
            buttonUrl: targetUrl,
          });
        }

        sentCount++;
        // Small 80ms delay between emails to respect provider burst limits
        await delay(80);
      } catch (err) {
        console.error(`Failed to send campaign email to ${recipient.email}:`, err.message);
        failedCount++;
        errors.push({ email: recipient.email, error: err.message });
      }
    }

    // 3. Log campaign to Supabase / Firestore (if not just a single test)
    if (targetAudience !== "test") {
      try {
        if (USE_SUPABASE) {
          const { getSupabaseAdmin } = require("../supabase");
          const supabase = getSupabaseAdmin();
          await supabase.from("email_campaigns").insert({
            id: `camp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            subject: customTitle || campaignName,
            audience: targetAudience,
            status: failedCount === 0 ? "sent" : "partial",
            sent_count: sentCount,
            metadata: {
              campaignName,
              template,
              discountCode: discountCode || null,
              discountPercentage: discountPercentage || null,
              totalRecipients: recipients.length,
              failedCount,
            },
            created_at: new Date().toISOString(),
            sent_at: new Date().toISOString(),
          });
        } else if (db) {
          await db.collection("emailCampaigns").add({
            campaignName,
            template,
            targetAudience,
            discountCode: discountCode || null,
            discountPercentage: discountPercentage || null,
            totalRecipients: recipients.length,
            sentCount,
            failedCount,
            createdAt: new Date(),
          });
        }
      } catch (logErr) {
        console.warn("Failed to log campaign:", logErr.message);
      }
    }

    if (sentCount === 0 && failedCount > 0) {
      const firstError = errors[0]?.error || "فشل إرسال البريد الإلكتروني عبر Resend";
      return res.status(400).json({
        success: false,
        message: `فشل الإرسال: ${firstError}`,
        stats: {
          total: recipients.length,
          sent: 0,
          failed: failedCount,
          errors: errors.slice(0, 5),
        },
      });
    }

    return res.status(200).json({
      success: true,
      message: `تم إرسال الحملة بنجاح إلى ${sentCount} من إجمالي ${recipients.length} مستلم.`,
      stats: {
        total: recipients.length,
        sent: sentCount,
        failed: failedCount,
        errors: errors.slice(0, 5), // return first 5 errors if any
      },
    });
  } catch (error) {
    console.error("Error in send-campaign API:", error);
    return res.status(500).json({
      success: false,
      message: "حدث خطأ أثناء تنفيذ حملة البريد الإلكتروني",
      error: error.message,
    });
  }
};

module.exports = allowCors(handler);
