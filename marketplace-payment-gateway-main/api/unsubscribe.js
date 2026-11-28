const crypto = require("crypto");
require("dotenv").config();

const USE_SUPABASE = !!(
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
);

function getSecretKey() {
  return (
    process.env.UNSUBSCRIBE_SECRET_KEY ||
    process.env.RESEND_API_KEY ||
    "enalah-outreach-secure-salt-2026-saudi-npo"
  );
}

function verifyToken(email, token) {
  if (!email || !token) return false;
  const normalized = (email || "").trim().toLowerCase();
  const secret = getSecretKey();
  const expected = crypto
    .createHmac("sha256", secret)
    .update(normalized)
    .digest("hex")
    .slice(0, 32);

  try {
    return crypto.timingSafeEqual(
      Buffer.from(expected, "utf8"),
      Buffer.from(token, "utf8")
    );
  } catch (err) {
    return false;
  }
}

/**
 * CORS Middleware
 */
const allowCors = (fn) => async (req, res) => {
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET,OPTIONS,POST"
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
  const query = req.query || {};
  const body = req.body || {};

  const email = (query.email || body.email || "").trim().toLowerCase();
  const token = query.token || body.token || "";
  const campaign = query.campaign || body.campaign || "nonprofit_outreach_2026";

  if (!email || !token) {
    if (req.method === "POST") {
      return res.status(400).json({ success: false, message: "Missing email or token." });
    }
    return res.status(400).send(`
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head><meta charset="utf-8"><title>خطأ في الطلب | منصة إنالة</title></head>
      <body style="font-family: sans-serif; background: #f8fafc; text-align: center; padding: 50px;">
        <h2 style="color: #ef4444;">رابط إلغاء الاشتراك غير مكتمل</h2>
        <p style="color: #64748b;">يرجى استخدام الرابط الموجود في ذيل الرسالة البريدية المستلمة.</p>
      </body>
      </html>
    `);
  }

  // Cryptographic Signature Verification
  if (!verifyToken(email, token)) {
    if (req.method === "POST") {
      return res.status(403).json({ success: false, message: "Invalid or forged unsubscribe token." });
    }
    return res.status(403).send(`
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head><meta charset="utf-8"><title>رمز غير صالح | منصة إنالة</title></head>
      <body style="font-family: sans-serif; background: #f8fafc; text-align: center; padding: 50px;">
        <h2 style="color: #ef4444;">رمز التحقق غير صالح أو منتهي</h2>
        <p style="color: #64748b;">لم نتمكن من التحقق من صحة الرابط لضمان أمان البريد الإلكتروني.</p>
      </body>
      </html>
    `);
  }

  // Record opt-out in Supabase
  try {
    if (USE_SUPABASE) {
      const { getSupabaseAdmin } = require("../supabase");
      const supabase = getSupabaseAdmin();
      await supabase.from("campaign_opt_outs").upsert({
        email,
        campaign_id: campaign,
        reason: req.method === "POST" ? "one_click_rfc8058" : "manual_link_click",
        unsubscribed_at: new Date().toISOString(),
        metadata: {
          userAgent: req.headers["user-agent"] || "",
          ip: req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "",
        },
      });
    }
  } catch (dbErr) {
    console.error("Failed to record opt-out in database:", dbErr);
  }

  // Handle RFC 8058 POST One-Click Unsubscribe
  if (req.method === "POST") {
    return res.status(200).json({ success: true, message: "Unsubscribed successfully." });
  }

  // Return clean Arabic confirmation page
  return res.status(200).send(`
    <!DOCTYPE html>
    <html dir="rtl" lang="ar">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>تم إلغاء الاشتراك بنجاح | منصة إنالة الإدارية</title>
      <style>
        body {
          margin: 0;
          padding: 0;
          background: #f1f5f9;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
          color: #1e293b;
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
        }
        .card {
          background: #ffffff;
          max-width: 500px;
          margin: 20px;
          padding: 40px 30px;
          border-radius: 12px;
          box-shadow: 0 4px 14px rgba(14, 51, 89, 0.08);
          border: 1px solid #e2e8f0;
          text-align: center;
        }
        .icon {
          width: 56px;
          height: 56px;
          background: #dcfce7;
          color: #16a34a;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 20px auto;
          font-size: 28px;
        }
        h1 {
          font-size: 22px;
          color: #0e3359;
          margin: 0 0 12px 0;
          font-weight: 700;
        }
        p {
          font-size: 15px;
          color: #475569;
          line-height: 1.7;
          margin: 0 0 24px 0;
        }
        .email-badge {
          background: #f8fafc;
          border: 1px solid #cbd5e1;
          padding: 6px 14px;
          border-radius: 6px;
          font-family: monospace;
          color: #0f172a;
          display: inline-block;
          margin-bottom: 24px;
        }
        .btn {
          background: #0e3359;
          color: #ffffff;
          padding: 12px 24px;
          border-radius: 8px;
          text-decoration: none;
          font-weight: 600;
          display: inline-block;
          transition: background 0.2s;
        }
        .btn:hover {
          background: #1e5a8a;
        }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="icon">✓</div>
        <h1>تم إلغاء الاشتراك بنجاح</h1>
        <p>تم استبعاد بريدك المؤسسي بنجاح من قائمة المراسلات التعريفية لمنصة إنالة الإدارية، ولن تتلقى منظمتكم أي رسائل تعريفية أخرى منا.</p>
        <div class="email-badge">${email}</div>
        <div>
          <a href="https://enalink.sa" class="btn">زيارة موقع منصة إنالة</a>
        </div>
      </div>
    </body>
    </html>
  `);
};

module.exports = allowCors(handler);
