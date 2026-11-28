const { sendPasswordResetEmail } = require("../utils/resendEmail");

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

const USE_SUPABASE = !!(
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
);

const handler = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ success: false, message: "Method Not Allowed" });
  }

  try {
    const { email } = req.body || {};

    if (!email || !email.includes("@")) {
      return res.status(400).json({
        success: false,
        message: "يرجى إدخال بريد إلكتروني صحيح",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const redirectTo =
      req.body?.redirectTo ||
      process.env.PASSWORD_RESET_REDIRECT_URL ||
      "https://enalink.sa/auth/reset-password";

    // Prefer Supabase when configured (post-migration)
    if (USE_SUPABASE) {
      const { getSupabaseAdmin } = require("../supabase");
      const supabase = getSupabaseAdmin();

      const { data: listData } = await supabase.auth.admin.listUsers({
        page: 1,
        perPage: 1000,
      });
      const found = (listData?.users || []).find(
        (u) => (u.email || "").toLowerCase() === normalizedEmail
      );

      if (!found) {
        return res.status(200).json({
          success: true,
          message:
            "إذا كان البريد الإلكتروني مسجلاً، فستصلك رسالة إعادة التعيين قريباً.",
        });
      }

      let toName = found.user_metadata?.full_name || "عزيزنا المستخدم";
      try {
        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name, username")
          .eq("id", found.id)
          .maybeSingle();
        if (profile) {
          toName = profile.full_name || profile.username || toName;
        }
      } catch (_) {
        /* ignore */
      }

      const { data: linkData, error: linkErr } =
        await supabase.auth.admin.generateLink({
          type: "recovery",
          email: normalizedEmail,
          options: { redirectTo },
        });

      if (linkErr) throw linkErr;

      const resetLink =
        linkData?.properties?.action_link ||
        linkData?.action_link ||
        null;

      if (!resetLink) {
        throw new Error("Failed to generate Supabase recovery link");
      }

      await sendPasswordResetEmail({
        to: normalizedEmail,
        toName,
        resetLink,
      });

      return res.status(200).json({
        success: true,
        message:
          "إذا كان البريد الإلكتروني مسجلاً، فستصلك رسالة إعادة التعيين قريباً.",
      });
    }

    // Legacy Firebase path (pre-cutover / rollback)
    const { admin, db } = require("../firestore");

    let userRecord;
    try {
      userRecord = await admin.auth().getUserByEmail(normalizedEmail);
    } catch (authErr) {
      if (authErr.code === "auth/user-not-found") {
        return res.status(200).json({
          success: true,
          message:
            "إذا كان البريد الإلكتروني مسجلاً، فستصلك رسالة إعادة التعيين قريباً.",
        });
      }
      throw authErr;
    }

    let toName = userRecord.displayName || "عزيزنا المستخدم";
    try {
      const userDoc = await db.collection("users").doc(userRecord.uid).get();
      if (userDoc.exists) {
        toName = userDoc.data().fullName || userDoc.data().username || toName;
      }
    } catch (dbErr) {
      console.warn("Could not fetch user name from Firestore:", dbErr.message);
    }

    const resetLink = await admin.auth().generatePasswordResetLink(
      normalizedEmail,
      {
        url: redirectTo,
        handleCodeInApp: false,
      }
    );

    await sendPasswordResetEmail({
      to: normalizedEmail,
      toName,
      resetLink,
    });

    return res.status(200).json({
      success: true,
      message:
        "إذا كان البريد الإلكتروني مسجلاً، فستصلك رسالة إعادة التعيين قريباً.",
    });
  } catch (error) {
    console.error("send-password-reset error:", error);
    return res.status(500).json({
      success: false,
      message: "حدث خطأ أثناء إرسال رابط إعادة تعيين كلمة المرور.",
    });
  }
};

module.exports = allowCors(handler);
