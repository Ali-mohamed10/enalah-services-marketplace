const { wrapEmailTemplate, sendRawEmail } = require("./resendEmail");

/**
 * Safely format user-provided plain text to email HTML with proper line breaks (<br />)
 * and paragraphs, preserving user whitespace, lists, and formatting.
 */
function formatMessageToHtml(text, fallbackHtml = "") {
  if (!text || typeof text !== "string" || !text.trim()) {
    return fallbackHtml;
  }

  // If text already contains explicit HTML tags, preserve them and convert newlines to <br />
  const hasHtml = /<[a-z][\s\S]*>/i.test(text);
  if (hasHtml) {
    return text.replace(/\r\n|\r|\n/g, "<br />");
  }

  // Escape HTML entities to prevent broken markup
  const sanitized = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  // Convert double newlines into spaced paragraphs, and single newlines into <br />
  return sanitized
    .split(/\r\n\r\n|\n\n/)
    .map((paragraph) => {
      const trimmed = paragraph.trim();
      if (!trimmed) return "";
      const lines = trimmed.replace(/\r\n|\r|\n/g, "<br />");
      return `<p style="font-size: 15px; line-height: 1.8; color: #334155; margin: 0 0 16px 0; white-space: pre-line;">${lines}</p>`;
    })
    .filter(Boolean)
    .join("");
}

/**
 * 1. Special Offer / Discount Email for Buyers
 */
const sendSpecialOfferEmail = async ({
  to,
  toName = "عزيزنا العميل",
  discountCode = "WELCOME30",
  discountPercentage = 30,
  customTitle,
  customMessage,
  targetUrl = "https://enalink.sa",
}) => {
  const title = customTitle || `هدية خاصة لك من إنالة: كود خصم ${discountPercentage}% على جميع الخدمات! 🎁`;
  const preview = `استخدم الكود ${discountCode} واحصل على خصم ${discountPercentage}% عند طلب أي خدمة الآن.`;

  const bodyContent = `
    <h2 style="font-size: 21px; font-weight: 700; color: #0e3359; margin: 0 0 16px 0;">مرحباً ${toName} 👋</h2>
    <div style="margin: 0 0 20px 0;">
      ${formatMessageToHtml(
        customMessage,
        '<p style="font-size: 15px; line-height: 1.8; color: #334155; margin: 0 0 20px 0;">يسعدنا تواجدك معنا في <strong>منصة إنالة</strong>! ولأننا نحرص على تقديم أفضل تجربة لإنجاز أعمالك الإدارية والمهنية، يسرنا إهداؤك كود خصم حصري لتجربة خدماتنا الموثوقة.</p>'
      )}
    </div>

    <!-- Coupon Box -->
    <div style="background: linear-gradient(135deg, #f0f7ff 0%, #e0f2fe 100%); border: 2px dashed #0284c7; border-radius: 12px; padding: 24px 20px; text-align: center; margin: 24px 0 30px 0;">
      <p style="margin: 0 0 8px 0; font-size: 14px; font-weight: 600; color: #0369a1;">كود الخصم الحصري الخاص بك:</p>
      <div style="display: inline-block; background-color: #ffffff; border: 1px solid #bae6fd; padding: 10px 28px; border-radius: 8px; font-size: 22px; font-weight: 800; color: #0e3359; letter-spacing: 2px; font-family: monospace; box-shadow: 0 2px 8px rgba(2, 132, 199, 0.15);">
        ${discountCode}
      </div>
      <p style="margin: 12px 0 0 0; font-size: 14px; font-weight: 700; color: #16a34a;">
        وفر ${discountPercentage}% فوراً على طلبك القادم
      </p>
    </div>

    <!-- 3 Trust Guarantees -->
    <div style="background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-bottom: 28px;">
      <h3 style="font-size: 15px; font-weight: 700; color: #1e293b; margin: 0 0 14px 0;">لماذا تختار منصة إنالة؟</h3>
      <table border="0" cellpadding="0" cellspacing="0" width="100%">
        <tr>
          <td style="padding: 6px 0; font-size: 14px; color: #475569;">
            🛡️ <strong>ضمان استرداد كامل:</strong> حماية 100% لأموالك إذا لم يتم تنفيذ الخدمة كما هو مطلوب.
          </td>
        </tr>
        <tr>
          <td style="padding: 6px 0; font-size: 14px; color: #475569;">
            ⚡ <strong>مستقلون وخبراء معتمدون:</strong> كفاءات متخصصة في الخدمات الإدارية، القانونية، والمالية.
          </td>
        </tr>
        <tr>
          <td style="padding: 6px 0; font-size: 14px; color: #475569;">
            💬 <strong>متابعة وتواصل مستمر:</strong> نظام محادثات متطور لمتابعة مراحل العمل خطوة بخطوة.
          </td>
        </tr>
      </table>
    </div>

    <!-- CTA Button -->
    <div style="text-align: center; margin: 32px 0 15px 0;">
      <a href="${targetUrl}" target="_blank" style="background: linear-gradient(135deg, #0e3359 0%, #0284c7 100%); color: #ffffff; padding: 15px; text-decoration: none; border-radius: 10px; font-weight: 700; font-size: 16px; display: inline-block; box-shadow: 0 4px 14px rgba(14, 51, 89, 0.3);">
        استكشف الخدمات واستخدم الخصم الآن
      </a>
    </div>
  `;

  const text = `مرحباً ${toName}،\n\nهدية خاصة لك من منصة إنالة: كود خصم ${discountPercentage}%\nكود الخصم: ${discountCode}\n\nتصفح الخدمات الآن واستفد من الخصم:\n${targetUrl}\n\nمع تحيات فريق منصة إنالة\nhttps://enalink.sa`;

  return sendRawEmail({
    to,
    subject: title,
    html: wrapEmailTemplate({ title, bodyContent, previewText: preview }),
    text,
  });
};

/**
 * 2. Seller Empowerment & Sales Boost Email
 */
const sendSellerBoostEmail = async ({
  to,
  sellerName = "عزيزنا البائع",
  customTitle,
  customMessage,
  targetUrl = "https://enalink.sa/missing-services",
}) => {
  const title = customTitle || "فرص جديدة لزيادة مبيعاتك على منصة إنالة! 💼🚀";
  const preview = "نصائح وإرشادات لزيادة أرباحك وتلقي أولى طلباتك على منصة إنالة.";

  const bodyContent = `
    <h2 style="font-size: 21px; font-weight: 700; color: #0e3359; margin: 0 0 16px 0;">مرحباً ${sellerName} 💼</h2>
    <div style="margin: 0 0 20px 0;">
      ${formatMessageToHtml(
        customMessage,
        '<p style="font-size: 15px; line-height: 1.8; color: #334155; margin: 0 0 20px 0;">عملاء جدد يتصفحون <strong>منصة إنالة</strong> يومياً بحثاً عن خدماتك الإدارية والمهنية. نود مشاركتك أهم النصائح الذهبية للحصول على أولى طلباتك ومضاعفة مبيعاتك:</p>'
      )}
    </div>

    <!-- Tips Cards -->
    <div style="background-color: #f8fafc; border-right: 4px solid #0284c7; padding: 18px 20px; border-radius: 8px; margin-bottom: 16px;">
      <h4 style="margin: 0 0 6px 0; font-size: 15px; color: #0e3359; font-weight: 700;">1. تفقّد قسم الطلبات غير المتوفرة باستمرار</h4>
      <p style="margin: 0; font-size: 13.5px; color: #475569; line-height: 1.6;">
        ينشر المشترون طلباتهم الخاصة في هذا القسم، كن أول من يقدم عرضاً منافساً لكسب العميل مباشرة.
      </p>
    </div>

    <div style="background-color: #f8fafc; border-right: 4px solid #16a34a; padding: 18px 20px; border-radius: 8px; margin-bottom: 16px;">
      <h4 style="margin: 0 0 6px 0; font-size: 15px; color: #166534; font-weight: 700;">2. حدّث وصف خدماتك واجعلها واضحة ومقنعة</h4>
      <p style="margin: 0; font-size: 13.5px; color: #475569; line-height: 1.6;">
        اذكر بدقة ما سيحصل عليه المشتري، مع نماذج عمل سابقة وسرعة تسليم جذابة.
      </p>
    </div>

    <div style="background-color: #f8fafc; border-right: 4px solid #8b5cf6; padding: 18px 20px; border-radius: 8px; margin-bottom: 26px;">
      <h4 style="margin: 0 0 6px 0; font-size: 15px; color: #6b21a8; font-weight: 700;">3. سرعة الرد على الاستفسارات</h4>
      <p style="margin: 0; font-size: 13.5px; color: #475569; line-height: 1.6;">
        المشتري يفضل التعامل مع البائع المتواجد والسريع في تقديم الإجابات وحلول المشاكل.
      </p>
    </div>

    <!-- CTA Button -->
    <div style="text-align: center; margin: 32px 0 15px 0;">
      <a href="${targetUrl}" target="_blank" style="background: linear-gradient(135deg, #0e3359 0%, #0284c7 100%); color: #ffffff; padding: 14px; text-decoration: none; border-radius: 10px; font-weight: 700; font-size: 15px; display: inline-block; box-shadow: 0 4px 12px rgba(14, 51, 89, 0.25);">
        تصفح طلبات العملاء وقدم عروضك الآن
      </a>
    </div>
  `;

  const text = `مرحباً ${sellerName}،\n\nنصائح لزيادة مبيعاتك على منصة إنالة:\n1. تفقد قسم الطلبات غير المتوفرة باستمرار\n2. حدّث وصف خدماتك بدقة\n3. الرد السريع على الرسائل\n\nتصفح الطلبات:\n${targetUrl}\n\nمنصة إنالة\nhttps://enalink.sa`;

  return sendRawEmail({
    to,
    subject: title,
    html: wrapEmailTemplate({ title, bodyContent, previewText: preview }),
    text,
  });
};

/**
 * 3. General Re-Engagement Email
 */
const sendReengagementEmail = async ({
  to,
  toName = "عزيزنا المستخدم",
  customTitle,
  customMessage,
  targetUrl = "https://enalink.sa",
}) => {
  const title = customTitle || "اشتقنا لتواجدك في منصة إنالة! اكتشف الجديد 🌟";
  const preview = "خدمات إدارية جديدة ومميزات مطورة في انتظارك على منصة إنالة.";

  const bodyContent = `
    <h2 style="font-size: 21px; font-weight: 700; color: #0e3359; margin: 0 0 16px 0;">مرحباً ${toName} 🌟</h2>
    <div style="margin: 0 0 20px 0;">
      ${formatMessageToHtml(
        customMessage,
        '<p style="font-size: 15px; line-height: 1.8; color: #334155; margin: 0 0 20px 0;">لقد مر بعض الوقت منذ زيارتك الأخيرة لمنصة إنالة. نود أن نخبرك بأننا أضفنا العديد من الخدمات الإدارية والمهنية المميزة وطورنا تجربة المنصة لتلبي كافة احتياجاتك بكفاءة وسرعة.</p>'
      )}
    </div>

    <div style="background-color: #f0f7ff; border-right: 4px solid #0284c7; padding: 18px; border-radius: 8px; margin-bottom: 28px;">
      <p style="margin: 0; font-size: 14px; color: #0c4a6e; line-height: 1.7;">
        ✨ سواء كنت تبحث عن إنجاز معاملات إدارية، استشارات قانونية، خدمات مالية، أو ترغب في تقديم خدماتك لنخبة من العملاء — إنالة هي وجهتك الموثوقة الأولى.
      </p>
    </div>

    <div style="text-align: center; margin: 30px 0 15px 0;">
      <a href="${targetUrl}" target="_blank" style="background: linear-gradient(135deg, #0e3359 0%, #0284c7 100%); color: #ffffff; padding: 14px; text-decoration: none; border-radius: 10px; font-weight: 700; font-size: 15px; display: inline-block; box-shadow: 0 4px 12px rgba(14, 51, 89, 0.25);">
        زيارة المنصة واستكشاف الخدمات
      </a>
    </div>
  `;

  const text = `مرحباً ${toName}،\n\nاشتقنا لتواجدك في منصة إنالة!\nاكتشف أحدث الخدمات والمميزات المطورة الآن:\n${targetUrl}\n\nمنصة إنالة\nhttps://enalink.sa`;

  return sendRawEmail({
    to,
    subject: title,
    html: wrapEmailTemplate({ title, bodyContent, previewText: preview }),
    text,
  });
};

/**
 * 4. Custom Broadcast Email
 */
const sendCustomBroadcastEmail = async ({
  to,
  toName = "عزيزنا المستخدم",
  subject,
  contentHtml,
  contentText,
  buttonText = "زيارة المنصة",
  buttonUrl = "https://enalink.sa",
}) => {
  const title = subject || "رسالة هامة من منصة إنالة";
  const preview = contentText ? contentText.substring(0, 100).replace(/\r\n|\r|\n/g, " ") : "إشعار جديد من منصة إنالة";

  const formattedContent = contentHtml
    ? contentHtml.replace(/\r\n|\r|\n/g, "<br />")
    : formatMessageToHtml(
        contentText,
        '<p style="font-size: 15px; line-height: 1.8; color: #334155; margin: 0;">رسالة جديدة من إدارة منصة إنالة.</p>'
      );

  const bodyContent = `
    <h2 style="font-size: 21px; font-weight: 700; color: #0e3359; margin: 0 0 16px 0;">مرحباً ${toName}،</h2>
    <div style="margin: 0 0 24px 0;">
      ${formattedContent}
    </div>

    ${
      buttonUrl
        ? `
      <div style="text-align: center; margin: 30px 0 15px 0;">
        <a href="${buttonUrl}" target="_blank" style="background: linear-gradient(135deg, #0e3359 0%, #0284c7 100%); color: #ffffff; padding: 14px; text-decoration: none; border-radius: 8px; font-weight: 700; font-size: 15px; display: inline-block; box-shadow: 0 4px 12px rgba(14, 51, 89, 0.25);">
          ${buttonText}
        </a>
      </div>
    `
        : ""
    }
  `;

  return sendRawEmail({
    to,
    subject: title,
    html: wrapEmailTemplate({ title, bodyContent, previewText: preview }),
    text: contentText || title,
  });
};

module.exports = {
  formatMessageToHtml,
  sendSpecialOfferEmail,
  sendSellerBoostEmail,
  sendReengagementEmail,
  sendCustomBroadcastEmail,
};
