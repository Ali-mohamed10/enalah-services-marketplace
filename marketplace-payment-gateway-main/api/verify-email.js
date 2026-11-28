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
  // Allow only GET
  if (req.method !== "GET") {
    return res
      .status(405)
      .json({ success: false, message: "Method Not Allowed" });
  }

  try {
    const { token } = req.query;

    if (!token) {
      return res.status(400).json({
        success: false,
        message: "Token is required",
      });
    }

    if (USE_SUPABASE) {
      const { getSupabaseAdmin } = require("../supabase");
      const supabase = getSupabaseAdmin();

      const { data: verificationData, error: vErr } = await supabase
        .from("email_verifications")
        .select("*")
        .or(`id.eq.${token},token.eq.${token}`)
        .maybeSingle();

      if (vErr || !verificationData) {
        return res.status(400).json({
          success: false,
          message: "Invalid verification token",
        });
      }

      if (verificationData.verified) {
        return res.status(400).json({
          success: false,
          message: "Token has already been used",
        });
      }

      if (verificationData.expires_at && new Date() > new Date(verificationData.expires_at)) {
        return res.status(400).json({
          success: false,
          message: "Token has expired",
        });
      }

      const userId = verificationData.user_id;
      const nowIso = new Date().toISOString();

      await supabase
        .from("email_verifications")
        .update({
          verified: true,
          verified_at: nowIso,
        })
        .eq("id", verificationData.id);

      if (userId) {
        const { data: updatedProfile } = await supabase
          .from("profiles")
          .update({
            email_verified: true,
            updated_at: nowIso,
          })
          .eq("id", userId)
          .select("id, username, email, full_name, user_type")
          .maybeSingle();

        try {
          await supabase.auth.admin.updateUserById(userId, { email_confirm: true });
        } catch (authSyncErr) {
          console.warn("Could not sync email_confirm with Supabase Auth:", authSyncErr.message);
        }

        return res.status(200).json({
          success: true,
          message: "تم تأكيد بريدك الإلكتروني بنجاح.",
          user: updatedProfile || { id: userId, email: verificationData.email },
        });
      }
    }

    // 1. Get verification document from Firestore
    const verificationRef = db.collection("emailVerifications").doc(token);
    const verificationDoc = await verificationRef.get();

    if (!verificationDoc.exists) {
      return res.status(400).json({
        success: false,
        message: "Invalid verification token",
      });
    }

    const verificationData = verificationDoc.data();

    // 2. Validate token (Used?)
    if (verificationData.used) {
      return res.status(400).json({
        success: false,
        message: "Token has already been used",
      });
    }

    // 3. Validate expiration
    const now = admin.firestore.Timestamp.now();
    if (verificationData.expiresAt && now > verificationData.expiresAt) {
      return res.status(400).json({
        success: false,
        message: "Token has expired",
      });
    }

    // 4. Update User in Firestore and Token status (Atomic update)
    const userId = verificationData.userId;
    const userRef = db.collection("users").doc(userId);

    const batch = db.batch();

    // Update user in Firestore
    batch.update(userRef, { 
      emailVerified: true,
      updatedAt: admin.firestore.Timestamp.now()
    });

    // Mark token as used
    batch.update(verificationRef, { 
      used: true,
      verifiedAt: admin.firestore.Timestamp.now()
    });

    await batch.commit();

    // 5. Sync with Firebase Auth user record
    try {
      await admin.auth().updateUser(userId, { emailVerified: true });
    } catch (authSyncErr) {
      console.warn("Could not sync emailVerified with Firebase Auth user:", authSyncErr.message);
    }

    return res.status(200).json({
      success: true,
      message: "تم تأكيد بريدك الإلكتروني بنجاح.",
    });
  } catch (error) {
    console.error("Error in verify-email:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};

module.exports = allowCors(handler);
