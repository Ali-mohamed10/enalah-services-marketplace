const crypto = require("crypto");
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

const { sendAccountVerificationEmail } = require("../utils/resendEmail");

/**
 * CORS Middleware for Vercel Serverless Functions
 */
const allowCors = (fn) => async (req, res) => {
  res.setHeader("Access-Control-Allow-Credentials", true);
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

const handler = async (req, res) => {
  if (req.method !== "POST") {
    return res
      .status(405)
      .json({ success: false, message: "Method Not Allowed" });
  }

  try {
    const { userId, email, name } = req.body || {};

    if (!userId || !email) {
      return res.status(400).json({
        success: false,
        message: "Missing userId or email",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // 1. Fetch user display name if not provided
    let toName = name || "مستخدم";
    if (!name) {
      try {
        if (USE_SUPABASE) {
          const { getSupabaseAdmin } = require("../supabase");
          const supabase = getSupabaseAdmin();
          const { data: p } = await supabase
            .from("profiles")
            .select("full_name, username")
            .eq("id", userId)
            .maybeSingle();
          if (p) {
            toName = p.full_name || p.username || toName;
          }
        } else if (db) {
          const userDoc = await db.collection("users").doc(userId).get();
          if (userDoc.exists) {
            toName = userDoc.data().fullName || userDoc.data().username || toName;
          }
        }
      } catch (e) {
        console.warn("Could not fetch user name:", e.message);
      }
    }

    // 2. Generate secure token
    const token = crypto.randomBytes(32).toString("hex");

    // 3. Save to emailVerifications (24 hours expiry)
    const expiresAtDate = new Date(Date.now() + 24 * 60 * 60 * 1000);

    if (USE_SUPABASE) {
      const { getSupabaseAdmin } = require("../supabase");
      const supabase = getSupabaseAdmin();
      await supabase.from("email_verifications").upsert({
        id: token,
        token: token,
        user_id: userId,
        email: normalizedEmail,
        verified: false,
        expires_at: expiresAtDate.toISOString(),
        created_at: new Date().toISOString(),
      });
    } else if (db && admin) {
      const expiresAt = admin.firestore.Timestamp.fromMillis(expiresAtDate.getTime());
      await db.collection("emailVerifications").doc(token).set({
        userId,
        email: normalizedEmail,
        expiresAt,
        used: false,
        createdAt: admin.firestore.Timestamp.now(),
      });
    }

    // 5. Build verification link
    const frontendUrl = process.env.FRONTEND_URL || "https://enalink.sa";
    const verificationLink = `${frontendUrl}/verify-email?token=${token}`;

    // 6. Send Email via Resend
    await sendAccountVerificationEmail({
      to: normalizedEmail,
      verificationLink,
      toName,
    });

    return res.status(200).json({
      success: true,
      message: "تم إرسال رابط تأكيد البريد الإلكتروني بنجاح.",
    });
  } catch (error) {
    console.error("Error in send-email-verification:", error);
    return res.status(500).json({
      success: false,
      message: "حدث خطأ أثناء إرسال رابط التحقق.",
      error: error.message,
    });
  }
};

module.exports = allowCors(handler);
