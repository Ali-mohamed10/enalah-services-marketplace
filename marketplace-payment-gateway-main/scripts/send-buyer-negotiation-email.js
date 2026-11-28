const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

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

const { Resend } = require("resend");

const resendApiKey = process.env.RESEND_API_KEY;
if (!resendApiKey) {
  console.error("❌ RESEND_API_KEY is not defined in environment variables.");
  process.exit(1);
}

const resend = new Resend(resendApiKey);
const DEFAULT_FROM = process.env.RESEND_FROM_EMAIL || "enalink.sa <support@enalink.sa>";

/**
 * Modern, branded responsive email template for Enalah Platform
 */
const wrapEmailTemplate = ({ title, bodyContent, previewText = "" }) => {
  return `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html dir="rtl" xmlns="http://www.w3.org/1999/xhtml" lang="ar">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>${title}</title>
  <style type="text/css">
    body, table, td, p, a, li {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #f0f7ff; text-align: right;" dir="rtl">
  <div style="display: none; font-size: 1px; color: #f0f7ff; line-height: 1px; max-height: 0px; max-width: 0px; opacity: 0; overflow: hidden;">
    ${previewText}
  </div>

  <table border="0" cellpadding="0" cellspacing="0" width="100%" style="table-layout: fixed; background-color: #f0f7ff;">
    <tr>
      <td align="center" style="padding: 30px 15px;">
        <table border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(14, 51, 89, 0.08); border: 1px solid #e2e8f0;">
          
          <!-- Header -->
          <tr>
            <td align="center" style="padding: 32px 20px; background: linear-gradient(135deg, #0e3359 0%, #558baf 100%); text-align: center;">
              <h1 style="color: #ffffff; margin: 0; font-size: 26px; font-weight: 700;">منصة إنالة</h1>
              <p style="color: #e0f2fe; margin: 6px 0 0 0; font-size: 13px;">Enalah Administrative Platform</p>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding: 36px 30px; color: #1e293b; direction: rtl; text-align: right;">
              ${bodyContent}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding: 24px 20px; background-color: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center; color: #64748b; font-size: 12px;">
              <p style="margin: 0 0 8px 0;">منصة إنالة — بوابتك الموثوقة للخدمات الإدارية والاستشارية في المملكة العربية السعودية</p>
              <p style="margin: 0;">© ${new Date().getFullYear()} Enalah. جميع الحقوق محفوظة.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
};

/**
 * Sends Negotiation Encouragement Email to Buyer
 */
async function sendBuyerNegotiationEmail({
  to,
  buyerName = "محمد ال سالم",
  sellerName = "محمد علي",
  chatUrl = "https://enalink.sa/messages",
}) {
  const subject = `💡 بخصوص استفسارك مع ${sellerName}: الأسعار ونطاق العمل قابلة للتفاوض بما يناسب ميزانيتك!`;
  const preview = `هل ما زلت بحاجة للخدمة؟ يمكنك التفاوض على السعر أو تقسيم العمل لمراحل تناسبك`;

  const bodyContent = `
    <h2 style="font-size: 20px; font-weight: 700; color: #0e3359; margin: 0 0 16px 0;">
      مرحباً أستاذ ${buyerName} 👋
    </h2>

    <p style="font-size: 15px; line-height: 1.8; color: #334155; margin: 0 0 16px 0;">
      نأمل أن تكون بأتم الصحة والعافية. نتابع معك بخصوص محادثتك واستفسارك السابق مع المستقل <strong>«${sellerName}»</strong> عبر منصة إنالة.
    </p>

    <!-- Key Guidance Callout Box -->
    <div style="background-color: #f8fafc; border-right: 4px solid #558baf; padding: 18px 20px; border-radius: 8px; margin-bottom: 24px;">
      <p style="margin: 0 0 8px 0; font-size: 14.5px; font-weight: 700; color: #0e3359;">
        💡 نصيحة تهمك قبل اتخاذ القرار:
      </p>
      <p style="margin: 0; font-size: 14px; color: #334155; line-height: 1.7;">
        في منصة إنالة، عروض الأسعار الأولية ليست نهائية! إذا كان العرض المطروح أعلى من الميزانية المخصصة لمشروعك، فالمستقلون يرحبون دائماً بالتفاوض والوصول إلى حلول مخصصة تخدمك وتناسب إمكانياتك.
      </p>
    </div>

    <h3 style="font-size: 16px; font-weight: 700; color: #0e3359; margin: 0 0 12px 0;">
      خيارات مرنة يمكنك مناقشتها مع مقدم الخدمة الآن:
    </h3>

    <ul style="font-size: 14px; color: #475569; line-height: 1.9; margin: 0 0 24px 0; padding-right: 20px;">
      <li style="margin-bottom: 8px;">
        <strong>تحديد ميزانيتك المقترحة:</strong> يمكنك ببساطة إبلاغ المستقل بميزانيتك المتاحة (مثلاً: <em>«ميزانيتي المخصصة للعمل هي كذا»</em>) وسيقوم بتكييف نطاق العمل بما يناسبها.
      </li>
      <li style="margin-bottom: 8px;">
        <strong>تقسيم العمل إلى مراحل (Milestones):</strong> يمكنك الاتفاق على تنفيذ المرحلة الأكثر أولوية حالياً بتكلفة مخفضة، ثم استكمال باقي المراحل لاحقاً.
      </li>
      <li style="margin-bottom: 8px;">
        <strong>تقليص نطاق المتطلبات:</strong> التركيز على الأولويات الأساسية فقط لتخفيض التكلفة الإجمالية للخدمة.
      </li>
    </ul>

    <!-- Escrow Protection Badge -->
    <div style="background-color: #ecfdf5; border: 1px solid #a7f3d0; padding: 14px 18px; border-radius: 8px; margin-bottom: 28px;">
      <p style="margin: 0; font-size: 13.5px; color: #065f46; line-height: 1.6;">
        🛡️ <strong>حقوقك المالية محفوظة 100%:</strong> منصة إنالة تضمن أمان أي مبلغ تدفعه عبر نظام الحجز المالي (Escrow)؛ حيث لا يتم تحويل أي مبلغ للبائع إلا بعد استلامك للمخرجات واعتمادك التام لجودة العمل.
      </p>
    </div>

    <!-- CTA Button -->
    <div style="text-align: center; margin: 32px 0 16px 0;">
      <a href="${chatUrl}" target="_blank" style="background: linear-gradient(135deg, #0e3359 0%, #558baf 100%); color: #ffffff; padding: 14px 34px; text-decoration: none; border-radius: 8px; font-weight: 700; font-size: 15px; display: inline-block; box-shadow: 0 4px 12px rgba(14, 51, 89, 0.2);">
        فتح المحادثة ومناقشة تفاصيل السعر والميزانية 💬
      </a>
    </div>

    <p style="font-size: 13px; color: #94a3b8; text-align: center; margin: 16px 0 0 0;">
      فريق دعم إنالة متاح دائماً لمساعدتك في حال احتجت لأي مساعدة أو ترشيح مستقلين آخرين.
    </p>
  `;

  const plainText = `مرحباً أستاذ ${buyerName}،\n\nنتابع معك بخصوص استفسارك مع «${sellerName}» عبر منصة إنالة.\n\nنود إفادتك بأن عروض الأسعار ليست نهائية؛ يمكنك دائماً مناقشة مقدم الخدمة واقتراح ميزانيتك المناسبة، أو تقسيم العمل إلى مراحل لتقليل التكلفة بما يناسبك.\n\nلمتابعة المحادثة والتفاوض الآن:\n${chatUrl}\n\nحقوقك المالية محمية بنظام الحجز المالي في إنالة.\n\nمنصة إنالة\nhttps://enalink.sa`;

  console.log(`🚀 جاري إرسال إيميل التفاوض إلى: ${to} (${buyerName})...`);

  const response = await resend.emails.send({
    from: DEFAULT_FROM,
    to: [to],
    subject,
    html: wrapEmailTemplate({ title: subject, bodyContent, previewText: preview }),
    text: plainText,
  });

  return response;
}

async function findBuyerAndSend(explicitEmail) {
  let targetEmail = explicitEmail;
  let buyerName = "محمد ال سالم";
  let sellerName = "محمد علي";

  if (!targetEmail) {
    console.log("🔍 البحث عن بيانات المشتري (محمد ال سالم) في قاعدة البيانات...");
    let foundUser = null;

    if (USE_SUPABASE) {
      const { getSupabaseAdmin } = require("../supabase");
      const supabase = getSupabaseAdmin();
      const { data: profiles, error } = await supabase.from("profiles").select("*");
      if (!error && Array.isArray(profiles)) {
        foundUser = profiles.find((u) => {
          const fn = u.full_name || u.username || "";
          return fn.includes("محمد") && fn.includes("سالم");
        });
        if (foundUser) {
          foundUser.fullName = foundUser.full_name;
        }
      }
    } else if (db) {
      const usersSnap = await db.collection("users").get();
      usersSnap.forEach((doc) => {
        const data = doc.data();
        const fullName = data.fullName || data.name || "";
        if (fullName.includes("محمد") && fullName.includes("سالم")) {
          foundUser = { id: doc.id, ...data };
        }
      });
    }

    if (foundUser && foundUser.email) {
      targetEmail = foundUser.email;
      buyerName = foundUser.fullName || buyerName;
      console.log(`🎯 تم العثور على المشتري: ${buyerName} (${targetEmail})`);
    } else {
      console.log("⚠️ لم يتم العثور على إيميل للمشتري بالاسم. يرجى تمرير الإيميل كمعامل.");
      console.log("الاستخدام: node scripts/send-buyer-negotiation-email.js <buyer_email>");
      process.exit(1);
    }
  }

  const result = await sendBuyerNegotiationEmail({
    to: targetEmail,
    buyerName,
    sellerName,
  });

  console.log("✅ تم إرسال الإيميل بنجاح:", result);
}

// Auto-run if executed directly
if (require.main === module) {
  const argEmail = process.argv[2];
  findBuyerAndSend(argEmail).catch((err) => {
    console.error("❌ خطأ أثناء تنفيذ السكريبت:", err);
  });
}

module.exports = { sendBuyerNegotiationEmail };
