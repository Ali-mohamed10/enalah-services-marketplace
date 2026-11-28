/**
 * Delete Auth user and all related records (admin or self-service).
 * POST { userId } with Bearer token matching userId or admin.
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
    if (!token) return res.status(401).json({ message: "Unauthorized" });

    const supabase = getSupabaseAdmin();
    const { data: callerData, error: callerErr } =
      await supabase.auth.getUser(token);
    if (callerErr || !callerData?.user) {
      return res.status(401).json({ message: "Invalid token" });
    }

    const { userId } = req.body || {};
    if (!userId) {
      return res.status(400).json({ message: "userId required" });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", callerData.user.id)
      .maybeSingle();

    const isSelf = callerData.user.id === userId;
    const isAdmin = profile?.role === "admin";
    if (!isSelf && !isAdmin) {
      return res.status(403).json({ message: "Forbidden" });
    }

    // 1. Delete all user-associated records across tables using service_role
    try {
      await supabase.from("user_presence").delete().eq("user_id", userId);
      await supabase.from("favorites").delete().eq("user_id", userId);
      await supabase.from("email_verifications").delete().eq("user_id", userId);
      await supabase.from("identity_verification_requests").delete().eq("user_id", userId);
      await supabase.from("service_verification_requests").delete().eq("user_id", userId);
      await supabase.from("withdraw_requests").delete().or(`user_id.eq.${userId},seller_id.eq.${userId}`);
      await supabase.from("problem_reports").delete().or(`buyer_id.eq.${userId},seller_id.eq.${userId}`);
      await supabase.from("service_views").delete().eq("viewer_id", userId);
      await supabase.from("chat_read_state").delete().eq("user_id", userId);
      await supabase.from("messages").delete().eq("sender_id", userId);
      await supabase.from("chats").delete().or(`buyer_id.eq.${userId},seller_id.eq.${userId}`);
      await supabase.from("reviews").delete().or(`buyer_id.eq.${userId},seller_id.eq.${userId}`);
      await supabase.from("services").delete().eq("user_id", userId);
      await supabase.from("profiles").delete().eq("id", userId);
    } catch (dbCleanupErr) {
      console.warn("DB cleanup warning during user deletion:", dbCleanupErr);
    }

    // 2. Delete user from auth.users (Supabase Auth)
    const { error: authErr } = await supabase.auth.admin.deleteUser(userId);
    if (authErr) {
      console.error("deleteUser from auth.users error:", authErr);
      return res.status(400).json({ message: authErr.message });
    }

    return res.status(200).json({ success: true, message: "User deleted completely" });
  } catch (err) {
    console.error("admin-delete-user error:", err);
    return res.status(500).json({ message: err.message || "Server error" });
  }
};

module.exports = allowCors(handler);
