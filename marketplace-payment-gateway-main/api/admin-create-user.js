/**
 * Admin-only: create a Supabase Auth user + profile without switching admin session.
 * POST { email, password, userData }
 * Authorization: Bearer <admin access token>
 */
const { getSupabaseAdmin } = require("../supabase");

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
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const supabase = getSupabaseAdmin();
    const { data: callerData, error: callerErr } =
      await supabase.auth.getUser(token);
    if (callerErr || !callerData?.user) {
      return res.status(401).json({ message: "Invalid token" });
    }

    const { data: callerProfile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", callerData.user.id)
      .maybeSingle();

    if (callerProfile?.role !== "admin") {
      return res.status(403).json({ message: "Admin only" });
    }

    const { email, password, userData = {} } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ message: "email and password required" });
    }

    const { data: created, error: createErr } =
      await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: !!userData.emailVerified,
        user_metadata: {
          full_name: userData.fullName,
          username: userData.username,
        },
      });

    if (createErr) {
      return res.status(400).json({ message: createErr.message });
    }

    const user = created.user;
    const role = userData.role === "admin" ? "admin" : "user";

    await supabase.from("profiles").upsert({
      id: user.id,
      email,
      full_name: userData.fullName || null,
      username: userData.username || null,
      job_title: userData.jobTitle || null,
      user_type: userData.userType || null,
      region: userData.region || "",
      phone_number: userData.phoneNumber || "",
      profile_image_url: userData.profileImageUrl || "",
      role,
      wallet_balance: 0,
      verification_status:
        userData.verificationStatus ||
        (userData.userType === "buyer" ? "approved" : "not_submitted"),
      verified_identity:
        userData.verifiedIdentity ?? userData.userType === "buyer",
      email_verified: !!userData.emailVerified,
      terms_accepted: !!userData.termsAccepted,
      terms_accepted_at: userData.termsAccepted
        ? new Date().toISOString()
        : null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    return res.status(200).json({
      success: true,
      user: { id: user.id, uid: user.id, email: user.email },
    });
  } catch (err) {
    console.error("admin-create-user error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
};

module.exports = allowCors(handler);
