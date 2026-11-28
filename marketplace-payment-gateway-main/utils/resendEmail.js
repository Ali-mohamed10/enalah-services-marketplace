const { Resend } = require("resend");
require("dotenv").config();

const resendApiKey = process.env.RESEND_API_KEY;
const resend = resendApiKey ? new Resend(resendApiKey) : null;

const DEFAULT_FROM = process.env.RESEND_FROM_EMAIL || "enalink.sa <support@enalink.sa>";
const DEFAULT_REPLY_TO = process.env.RESEND_REPLY_TO || "info@enalink.sa";

/**
 * Base email layout wrapper with modern, anti-spam optimized HTML
 */
const wrapEmailTemplate = ({ title, bodyContent, previewText = "" }) => {
  return `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html dir="rtl" xmlns="http://www.w3.org/1999/xhtml" lang="ar">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <meta name="x-apple-disable-message-reformatting" />
  <title>${title}</title>
  <style type="text/css">
    body, table, td, p, a, li, blockquote {
      -ms-text-size-adjust: 100%;
      -webkit-text-size-adjust: 100%;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
    }
    .rtl-text {
      direction: rtl !important;
      text-align: right !important;
    }
    .ltr-text {
      direction: ltr !important;
      display: inline-block;
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #f0f7ff; text-align: right;" dir="rtl">
  <!-- Hidden preheader text for email clients -->
  <div style="display: none; font-size: 1px; color: #f0f7ff; line-height: 1px; max-height: 0px; max-width: 0px; opacity: 0; overflow: hidden;">
    ${previewText}
  </div>

  <table border="0" cellpadding="0" cellspacing="0" width="100%" style="table-layout: fixed; background-color: #f0f7ff;">
    <tr>
      <td align="center" style="padding: 30px 15px;">
        <table border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(14, 51, 89, 0.08); border: 1px solid #e2e8f0;">
          
          <!-- Header with Enalah Brand Color -->
          <tr>
            <td align="center" style="padding: 32px 20px; background: linear-gradient(135deg, #0e3359 0%, #558baf 100%); text-align: center;">
              <h1 style="color: #ffffff; margin: 0; font-size: 26px; font-weight: 700; letter-spacing: 0.5px;">منصة إنالة</h1>
              <p style="color: #e0f2fe; margin: 6px 0 0 0; font-size: 13px;">Enalah Administrative Platform</p>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td class="rtl-text" style="padding: 36px 30px; color: #1e293b;">
              ${bodyContent}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding: 24px 30px; background-color: #f8fafc; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 12px; line-height: 1.6; text-align: center;">
              <p style="margin: 0 0 6px 0; font-weight: 600; color: #334155;">منصة إنالة للخدمات الإدارية والمهنية</p>
              <p style="margin: 0 0 8px 0;">الموقع الرسمي: <a href="https://enalink.sa" target="_blank" style="color: #558baf; text-decoration: none;">https://enalink.sa</a> | الدعم الفني: <a href="mailto:info@enalink.sa" style="color: #558baf; text-decoration: none;">info@enalink.sa</a></p>
              <p style="margin: 0; color: #94a3b8; font-size: 11px;">تصلك هذه الرسالة كإشعار رسمي من منصة إنالة. &copy; ${new Date().getFullYear()} Enalah. جميع الحقوق محفوظة.</p>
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
 * Send an email using Resend SDK
 */
const sendRawEmail = async ({ to, subject, html, text, replyTo = DEFAULT_REPLY_TO }) => {
  if (!resend) {
    console.error("[Resend] API key is missing. Set RESEND_API_KEY in environment variables.");
    throw new Error("Resend is not configured (missing RESEND_API_KEY)");
  }

  const payload = {
    from: DEFAULT_FROM,
    to: Array.isArray(to) ? to : [to],
    replyTo,
    subject,
    html,
    text,
  };

  const response = await resend.emails.send(payload);

  if (response.error) {
    console.error("[Resend] Error sending email:", response.error);
    throw new Error(response.error.message || "Failed to send email via Resend");
  }

  return response.data;
};

/**
 * 1. Comment Notification Email
 */
const sendCommentEmail = async ({ to, toName = "مستخدم", commenterName, commentContent, postContent, postUrl = "https://enalink.sa/missing-services" }) => {
  const title = "تعليق جديد على طلبك — منصة إنالة";
  const preview = `${commenterName} أضاف تعليقاً جديداً على طلب الخدمة الخاص بك`;
  
  const bodyContent = `
    <h2 style="font-size: 20px; font-weight: 700; color: #0f172a; margin: 0 0 16px 0;">مرحباً ${toName}،</h2>
    <p style="font-size: 15px; line-height: 1.8; color: #334155; margin: 0 0 20px 0;">
      نود إفادتك بأن <strong>${commenterName}</strong> قام بإضافة تعليق جديد على طلبك في منصة إنالة.
    </p>

    ${postContent ? `
      <p style="font-size: 13px; font-weight: 600; color: #64748b; margin: 0 0 6px 0;">الطلب الخاص بك:</p>
      <div style="background-color: #f8fafc; border-right: 3px solid #cbd5e1; padding: 12px 16px; border-radius: 6px; margin-bottom: 20px; color: #475569; font-size: 14px;">
        "${postContent}"
      </div>
    ` : ""}

    <div style="background-color: #f0fdf4; border-right: 4px solid #16a34a; padding: 16px; border-radius: 8px; margin-bottom: 28px;">
      <p style="margin: 0 0 6px 0; font-size: 13px; font-weight: 700; color: #166534;">نص التعليق:</p>
      <p style="margin: 0; font-size: 14px; color: #14532d; line-height: 1.6; white-space: pre-line;">"${(commentContent || "").replace(/\r\n|\r|\n/g, "<br />")}"</p>
    </div>

    <div style="text-align: center; margin: 30px 0 10px 0;">
      <a href="${postUrl}" target="_blank" style="background-color: #558baf; color: #ffffff; padding: 13px 36px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px; display: inline-block;">
        عرض التعليق في المنصة
      </a>
    </div>
  `;

  const text = `مرحباً ${toName}،\n\nقام ${commenterName} بإضافة تعليق جديد على طلبك في منصة إنالة:\n\n"${commentContent}"\n\nلعرض التعليق:\n${postUrl}\n\nمنصة إنالة\nhttps://enalink.sa`;

  return sendRawEmail({
    to,
    subject: title,
    html: wrapEmailTemplate({ title, bodyContent, previewText: preview }),
    text,
  });
};

/**
 * 2. Message Notification Email (When user is offline)
 */
const sendMessageNotificationEmail = async ({ to, toName = "مستخدم", senderName, messageText, chatUrl = "https://enalink.sa/messages" }) => {
  const title = "لديك رسالة خاصة جديدة — منصة إنالة";
  const preview = `رسالة جديدة من ${senderName} على منصة إنالة`;

  const bodyContent = `
    <h2 style="font-size: 20px; font-weight: 700; color: #0f172a; margin: 0 0 16px 0;">مرحباً ${toName}،</h2>
    <p style="font-size: 15px; line-height: 1.8; color: #334155; margin: 0 0 20px 0;">
      لديك رسالة خاصة جديدة على منصة <strong>إنالة</strong> من <strong>${senderName}</strong>:
    </p>

    <div style="background-color: #f8fafc; border-right: 4px solid #558baf; padding: 16px; border-radius: 8px; margin-bottom: 28px;">
      <p style="margin: 0 0 6px 0; font-size: 13px; font-weight: 700; color: #0e3359;">المرسل: ${senderName}</p>
      <p style="margin: 0; font-size: 14px; color: #334155; line-height: 1.6; white-space: pre-line;">"${(messageText || "").replace(/\r\n|\r|\n/g, "<br />")}"</p>
    </div>

    <div style="text-align: center; margin: 30px 0 10px 0;">
      <a href="${chatUrl}" target="_blank" style="background-color: #558baf; color: #ffffff; padding: 13px 36px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px; display: inline-block;">
        الرد على الرسالة
      </a>
    </div>
  `;

  const text = `مرحباً ${toName}،\n\nلديك رسالة خاصة جديدة من ${senderName} على منصة إنالة:\n\n"${messageText}"\n\nللرد على الرسالة:\n${chatUrl}\n\nمنصة إنالة\nhttps://enalink.sa`;

  return sendRawEmail({
    to,
    subject: title,
    html: wrapEmailTemplate({ title, bodyContent, previewText: preview }),
    text,
  });
};

/**
 * 3. Identity Verification Approval Email
 */
const sendVerificationApprovalEmail = async ({ to, toName = "مستخدم" }) => {
  const title = "تم توثيق هويتك بنجاح — منصة إنالة";
  const preview = "تهانينا! تم اعتماد طلب توثيق هويتك في منصة إنالة بنجاح.";

  const bodyContent = `
    <h2 style="font-size: 20px; font-weight: 700; color: #0f172a; margin: 0 0 16px 0;">مرحباً ${toName}،</h2>
    <p style="font-size: 15px; line-height: 1.8; color: #334155; margin: 0 0 20px 0;">
      يسعدنا إبلاغك بأنه قد تم <strong>اعتماد طلب توثيق هويتك بنجاح</strong> من قبل فريق إدارة منصة إنالة.
    </p>

    <div style="background-color: #f0fdf4; border-right: 4px solid #16a34a; padding: 18px; border-radius: 8px; margin-bottom: 28px;">
      <p style="margin: 0; font-size: 14px; font-weight: 600; color: #166534; line-height: 1.7;">
        ✓ أصبح حسابك الآن موثقاً بالكامل، ويمكنك الاستفادة من جميع المزايا وشراء وتقديم الخدمات بكل موثوقية وأمان.
      </p>
    </div>

    <div style="text-align: center; margin: 30px 0 10px 0;">
      <a href="https://enalink.sa" target="_blank" style="background-color: #558baf; color: #ffffff; padding: 13px 36px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px; display: inline-block;">
        الانتقال إلى حسابك
      </a>
    </div>
  `;

  const text = `مرحباً ${toName}،\n\nتهانينا! تم اعتماد طلب توثيق هويتك بنجاح في منصة إنالة.\n\nأصبح حسابك موثقاً بالكامل وجاهزاً للاستخدام.\n\nرابط المنصة: https://enalink.sa\n\nمنصة إنالة\ninfo@enalink.sa`;

  return sendRawEmail({
    to,
    subject: title,
    html: wrapEmailTemplate({ title, bodyContent, previewText: preview }),
    text,
  });
};

/**
 * 4. Account Setup / Email Verification Email
 */
const sendAccountVerificationEmail = async ({ to, verificationLink, toName = "مستخدم" }) => {
  const title = "إكمال إعداد حسابك في منصة إنالة";
  const preview = "يرجى تأكيد بريدك الإلكتروني لإكمال إعداد حسابك في منصة إنالة.";

  const bodyContent = `
    <h2 style="font-size: 20px; font-weight: 700; color: #0f172a; margin: 0 0 16px 0;">مرحباً ${toName}،</h2>
    <p style="font-size: 15px; line-height: 1.8; color: #334155; margin: 0 0 20px 0;">
      تلقيت هذه الرسالة لتأكيد بريدك الإلكتروني في منصة <strong>إنالة</strong>.
    </p>
    <p style="font-size: 15px; line-height: 1.8; color: #334155; margin: 0 0 24px 0;">
      لتأكيد بريدك والوصول إلى حسابك بكافة الصلاحيات، يرجى الضغط على الزر أدناه:
    </p>

    <div style="text-align: center; margin: 30px 0 25px 0;">
      <a href="${verificationLink}" target="_blank" style="background-color: #558baf; color: #ffffff; padding: 14px 40px; text-decoration: none; border-radius: 8px; font-weight: 700; font-size: 15px; display: inline-block; box-shadow: 0 4px 10px rgba(85, 139, 175, 0.25);">
        تأكيد البريد الإلكتروني
      </a>
    </div>

    <div style="background-color: #f8fafc; border-right: 4px solid #94a3b8; padding: 14px 16px; border-radius: 6px; margin-bottom: 24px;">
      <p style="font-size: 13px; color: #64748b; line-height: 1.7; margin: 0;">
        ⚠️ لأغراض أمنية، ينتهي هذا الرابط خلال 24 ساعة. إذا لم تكن قد طلبت ذلك، يمكنك تجاهل هذا البريد بأمان.
      </p>
    </div>
  `;

  const text = `مرحباً ${toName}،\n\nتلقيت هذه الرسالة لتأكيد حسابك في منصة إنالة.\n\nرابط التأكيد:\n${verificationLink}\n\nصلاحية الرابط 24 ساعة.\n\nمنصة إنالة\nhttps://enalink.sa`;

  return sendRawEmail({
    to,
    subject: title,
    html: wrapEmailTemplate({ title, bodyContent, previewText: preview }),
    text,
  });
};

/**
 * 5. Missing Service Request Notification Email (For Sellers)
 */
const sendMissingServiceEmail = async ({ to, sellerName = "مستخدم", buyerName = "عميل", serviceContent }) => {
  const title = "طلب خدمة جديد غير متوفرة — منصة إنالة";
  const preview = `قام ${buyerName} بنشر طلب خدمة جديد في منصة إنالة`;

  const bodyContent = `
    <h2 style="font-size: 20px; font-weight: 700; color: #0f172a; margin: 0 0 16px 0;">مرحباً ${sellerName}،</h2>
    <p style="font-size: 15px; line-height: 1.8; color: #334155; margin: 0 0 20px 0;">
      قام العميل <strong>${buyerName}</strong> بنشر طلب خدمة جديدة في قسم الخدمات غير المتوفرة على منصة إنالة:
    </p>

    <div style="background-color: #f8fafc; border-right: 4px solid #558baf; padding: 16px; border-radius: 8px; margin-bottom: 28px;">
      <p style="margin: 0; font-size: 14px; color: #334155; line-height: 1.7;">"${serviceContent}"</p>
    </div>

    <div style="text-align: center; margin: 30px 0 10px 0;">
      <a href="https://enalink.sa/missing-services" target="_blank" style="background-color: #558baf; color: #ffffff; padding: 13px 36px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px; display: inline-block;">
        عرض الطلب وتقديم عرض
      </a>
    </div>
  `;

  const text = `مرحباً ${sellerName}،\n\nطلب خدمة جديد من ${buyerName} على منصة إنالة:\n\n"${serviceContent}"\n\nلعرض الطلب:\nhttps://enalink.sa/missing-services\n\nمنصة إنالة\nhttps://enalink.sa`;

  return sendRawEmail({
    to,
    subject: title,
    html: wrapEmailTemplate({ title, bodyContent, previewText: preview }),
    text,
  });
};

/**
 * 6. Password Reset Email
 */
const sendPasswordResetEmail = async ({ to, resetLink, toName = "عزيزنا المستخدم" }) => {
  const title = "إعادة تعيين كلمة المرور — منصة إنالة";
  const preview = "تلقينا طلباً لإعادة تعيين كلمة المرور الخاصة بحسابك في منصة إنالة.";

  const bodyContent = `
    <h2 style="font-size: 20px; font-weight: 700; color: #0f172a; margin: 0 0 16px 0;">مرحباً ${toName}،</h2>
    <p style="font-size: 15px; line-height: 1.8; color: #334155; margin: 0 0 16px 0;">
      تلقينا طلباً لإعادة تعيين كلمة المرور الخاصة بحسابك في منصة <strong>إنالة</strong>.
    </p>
    <p style="font-size: 15px; line-height: 1.8; color: #334155; margin: 0 0 24px 0;">
      لتعيين كلمة مرور جديدة لحسابك، يرجى الضغط على الزر أدناه:
    </p>

    <div style="text-align: center; margin: 32px 0 28px 0;">
      <a href="${resetLink}" target="_blank" style="background-color: #558baf; color: #ffffff; padding: 14px 42px; text-decoration: none; border-radius: 8px; font-weight: 700; font-size: 15px; display: inline-block; box-shadow: 0 4px 10px rgba(85, 139, 175, 0.25);">
        تعيين كلمة مرور جديدة
      </a>
    </div>

    <div style="background-color: #f8fafc; border-right: 4px solid #94a3b8; padding: 14px 16px; border-radius: 6px; margin-bottom: 24px;">
      <p style="font-size: 13px; color: #64748b; line-height: 1.7; margin: 0;">
        ⚠️ <strong>تنبيه أمني:</strong> تنتهي صلاحية هذا الرابط خلال <strong>ساعة واحدة</strong>. إذا لم تكن قد طلبت إعادة تعيين كلمة المرور، يمكنك تجاهل هذه الرسالة بأمان وستظل كلمة مرورك الحالية دون تغيير.
      </p>
    </div>
  `;

  const text = `مرحباً ${toName}،\n\nتلقينا طلباً لإعادة تعيين كلمة المرور الخاصة بحسابك في منصة إنالة.\n\nرابط إعادة التعيين:\n${resetLink}\n\nصلاحية الرابط ساعة واحدة. إذا لم تطلب ذلك، يمكنك تجاهل هذه الرسالة بأمان.\n\nمنصة إنالة\nhttps://enalink.sa`;

  return sendRawEmail({
    to,
    subject: title,
    html: wrapEmailTemplate({ title, bodyContent, previewText: preview }),
    text,
  });
};

/**
 * 7. Service View Notification Email (When a user views a seller's service)
 */
const sendServiceViewEmail = async ({
  to,
  toName = "عزيزنا البائع",
  viewerName = "مستخدم",
  viewerUsername,
  serviceTitle,
  serviceId,
  viewerProfileUrl,
}) => {
  const title = `شاهد ${viewerName} خدمتك على منصة إنالة 👀`;
  const preview = `${viewerName} قام بالاطلاع على صفحة خدمتك "${serviceTitle}" في منصة إنالة.`;
  const profileUrl =
    viewerProfileUrl ||
    (viewerUsername
      ? `https://enalink.sa/user/${viewerUsername}`
      : "https://enalink.sa");

  const bodyContent = `
    <h2 style="font-size: 21px; font-weight: 700; color: #0e3359; margin: 0 0 16px 0;">مرحباً ${toName} 👋</h2>
    <p style="font-size: 15px; line-height: 1.8; color: #334155; margin: 0 0 20px 0;">
      نود إفادتك بأن <strong>${viewerName}</strong> قام بزيارة والاطلاع على صفحة خدمتك في منصة إنالة:
    </p>

    <div style="background-color: #f8fafc; border-right: 4px solid #0284c7; padding: 18px 20px; border-radius: 8px; margin-bottom: 24px;">
      <h3 style="margin: 0 0 6px 0; font-size: 16px; color: #0e3359; font-weight: 700;">${serviceTitle}</h3>
      <p style="margin: 0; font-size: 13.5px; color: #64748b;">
        الاهتمام بخدمتك فرصة رائعة للتواصل وتقديم أفضل العروض!
      </p>
    </div>

    <div style="background-color: #f0f7ff; border: 1px solid #bae6fd; padding: 18px; border-radius: 8px; margin-bottom: 28px;">
      <p style="margin: 0; font-size: 14px; color: #0369a1; line-height: 1.7;">
        💡 <strong>نصيحة:</strong> يمكنك زيارة الملف الشخصي للمهتم للتعرف عليه ومتابعة أي استفسارات أو طلبات خاصة قد يطرحها.
      </p>
    </div>

    <div style="text-align: center; margin: 30px 0 15px 0;">
      <a href="${profileUrl}" target="_blank" style="background: linear-gradient(135deg, #0e3359 0%, #0284c7 100%); color: #ffffff; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 700; font-size: 15px; display: inline-block; box-shadow: 0 4px 12px rgba(14, 51, 89, 0.25);">
        عرض الملف الشخصي لـ ${viewerName} 👤
      </a>
    </div>
  `;

  const text = `مرحباً ${toName}،\n\nقام ${viewerName} بالاطلاع على خدمتك "${serviceTitle}" في منصة إنالة.\n\nلمشاهدة ملفه الشخصي:\n${profileUrl}\n\nمنصة إنالة\nhttps://enalink.sa`;

  return sendRawEmail({
    to,
    subject: title,
    html: wrapEmailTemplate({ title, bodyContent, previewText: preview }),
    text,
  });
};

/**
 * 9. Unanswered Message Reminder Email — Tier 1 (24 Hours)
 * Supports role: "buyer" or "seller"
 */
const sendUnansweredReminder24hEmail = async ({
  to,
  toName = "مستخدم",
  senderName = "مستخدم من إنالة",
  messageText = "",
  chatUrl = "https://enalink.sa/messages",
  hoursElapsed = 24,
  role = "seller",
}) => {
  const isBuyer = role === "buyer";

  const title = isBuyer
    ? `📩 رد جديد من مقدم الخدمة ${senderName} بخصوص طلبك — منصة إنالة`
    : `💬 تذكير: ${senderName} بانتظار ردك على استفساره — منصة إنالة`;

  const preview = isBuyer
    ? `قام مقدم الخدمة ${senderName} بالرد على محادثتك في منصة إنالة`
    : `مرت ${hoursElapsed} ساعة دون رد على استفسار ${senderName} في منصة إنالة`;

  const introText = isBuyer
    ? `نود إفادتك بأن مقدم الخدمة <strong>${senderName}</strong> قام بإرسال رد جديد بخصوص خدمتك منذ أكثر من <strong>${hoursElapsed} ساعة</strong>. يرجى الاطلاع على الرسالة لمتابعة الاتفاق والبدء في تنفيذ طلبك:`
    : `نود تذكيرك بأن لديك استفساراً وارداً من العميل <strong>${senderName}</strong> منذ أكثر من <strong>${hoursElapsed} ساعة</strong> ولم يتم الرد عليه بعد. العميل ينتظر إجابتك للبدء في طلب الخدمة!`;

  const quoteHeader = isBuyer ? "نص رسالة مقدم الخدمة:" : "نص استفسار العميل:";

  const tipText = isBuyer
    ? `💡 <strong>نصيحة:</strong> المتابعة السريعة مع مقدم الخدمة تساعد في تسريع تنفيذ طلبك وتسليمه بالوقت المحدد والجودة المطلوبة.`
    : `💡 <strong>نصيحة ذهبية:</strong> الردود السريعة خلال 24 ساعة ترفع نسبة إتمام الصفقات بنسبة 60% وتمنح حسابك أفضلية في محركات بحث المنصة.`;

  const ctaText = isBuyer ? "متابعة المحادثة والاطلاع على الرد 💬" : "فتح المحادثة والرد الآن 💬";

  const bodyContent = `
    <h2 style="font-size: 20px; font-weight: 700; color: #0e3359; margin: 0 0 14px 0;">مرحباً ${toName} 👋</h2>
    <p style="font-size: 15px; line-height: 1.8; color: #334155; margin: 0 0 20px 0;">
      ${introText}
    </p>

    <div style="background-color: #f8fafc; border-right: 4px solid #558baf; padding: 16px 20px; border-radius: 8px; margin-bottom: 22px;">
      <p style="margin: 0 0 6px 0; font-size: 13px; font-weight: 700; color: #0e3359;">${quoteHeader}</p>
      <p style="margin: 0; font-size: 14.5px; color: #1e293b; line-height: 1.7; white-space: pre-line; font-style: italic;">
        "${(messageText || "").replace(/\r\n|\r|\n/g, "<br />")}"
      </p>
    </div>

    <div style="background-color: #eff6ff; border: 1px solid #bfdbfe; padding: 14px 18px; border-radius: 8px; margin-bottom: 28px;">
      <p style="margin: 0; font-size: 13.5px; color: #1e40af; line-height: 1.6;">
        ${tipText}
      </p>
    </div>

    <div style="text-align: center; margin: 28px 0 12px 0;">
      <a href="${chatUrl}" target="_blank" style="background: linear-gradient(135deg, #0e3359 0%, #558baf 100%); color: #ffffff; padding: 14px 34px; text-decoration: none; border-radius: 8px; font-weight: 700; font-size: 15px; display: inline-block; box-shadow: 0 4px 12px rgba(14, 51, 89, 0.2);">
        ${ctaText}
      </a>
    </div>
  `;

  const text = isBuyer
    ? `مرحباً ${toName}،\n\nقام مقدم الخدمة ${senderName} بإرسال رد جديد في منصة إنالة:\n\n"${messageText}"\n\nلمتابعة المحادثة والاطلاع على الرد:\n${chatUrl}\n\nمنصة إنالة\nhttps://enalink.sa`
    : `مرحباً ${toName}،\n\nنود تذكيرك بأن لديك استفساراً وارداً من ${senderName} في منصة إنالة منذ أكثر من ${hoursElapsed} ساعة:\n\n"${messageText}"\n\nللرد على العميل ومتابعة الطلب:\n${chatUrl}\n\nمنصة إنالة\nhttps://enalink.sa`;

  return sendRawEmail({
    to,
    subject: title,
    html: wrapEmailTemplate({ title, bodyContent, previewText: preview }),
    text,
  });
};

/**
 * 10. Unanswered Message Reminder Email — Tier 2 (48 Hours Final Notice)
 * Supports role: "buyer" or "seller"
 */
const sendUnansweredReminder48hEmail = async ({
  to,
  toName = "مستخدم",
  senderName = "مستخدم من إنالة",
  messageText = "",
  chatUrl = "https://enalink.sa/messages",
  role = "seller",
}) => {
  const isBuyer = role === "buyer";

  const title = isBuyer
    ? `⏳ مقدم الخدمة ${senderName} بانتظار ردك لاستكمال طلبك — منصة إنالة`
    : `⏳ فرصة عمل بانتظار ردك: ${senderName} ما زال مهتماً بخدمتك — منصة إنالة`;

  const preview = isBuyer
    ? `تذكير: مقدم الخدمة ${senderName} بانتظار ردك لمتابعة تفاصيل الطلب`
    : `تنبيه أخير: ${senderName} ينتظر ردك على استفساره في منصة إنالة`;

  const introText = isBuyer
    ? `مرت <strong>48 ساعة</strong> على رسالة مقدم الخدمة <strong>${senderName}</strong> في منصة إنالة دون ردك. نود تذكيرك بمتابعة المحادثة لتأكيد متطلباتك حتى يتمكن مقدم الخدمة من إنجاز العمل بالوقت المحدد.`
    : `مرت <strong>48 ساعة</strong> على استفسار العميل <strong>${senderName}</strong> ولم تتواصل معه بعد. تأخر الرد قد يضطر العميل للبحث عن مزود خدمة آخر أو إلغاء الطلب.`;

  const quoteHeader = isBuyer ? "رسالة مقدم الخدمة المعلقة:" : "استفسار العميل المعلق:";

  const noteText = isBuyer
    ? `حتى لو كنت غير مستعد حالياً، يمكنك إرسال رد سريع لمقدم الخدمة لتأكيد اهتمامك أو إفادته بالوقت المناسب للبدء.`
    : `حتى لو كنت مشغولاً حالياً، يمكنك إرسال رد سريع للعميل لإفادته بالوقت المناسب لتقديم عرضك.`;

  const ctaText = isBuyer ? "فتح المحادثة ومتابعة الطلب ⚡" : "الرد على العميل قبل فوات الفرصة ⚡";

  const bodyContent = `
    <h2 style="font-size: 20px; font-weight: 700; color: ${isBuyer ? "#0e3359" : "#b91c1c"}; margin: 0 0 14px 0;">مرحباً ${toName}،</h2>
    <p style="font-size: 15px; line-height: 1.8; color: #334155; margin: 0 0 20px 0;">
      ${introText}
    </p>

    <div style="background-color: ${isBuyer ? "#f8fafc" : "#fef2f2"}; border-right: 4px solid ${isBuyer ? "#0284c7" : "#ef4444"}; padding: 16px 20px; border-radius: 8px; margin-bottom: 22px;">
      <p style="margin: 0 0 6px 0; font-size: 13px; font-weight: 700; color: ${isBuyer ? "#0e3359" : "#991b1b"};">${quoteHeader}</p>
      <p style="margin: 0; font-size: 14.5px; color: ${isBuyer ? "#1e293b" : "#7f1d1d"}; line-height: 1.7; white-space: pre-line;">
        "${(messageText || "").replace(/\r\n|\r|\n/g, "<br />")}"
      </p>
    </div>

    <p style="font-size: 14px; color: #64748b; line-height: 1.7; margin-bottom: 26px;">
      ${noteText}
    </p>

    <div style="text-align: center; margin: 28px 0 12px 0;">
      <a href="${chatUrl}" target="_blank" style="background: linear-gradient(135deg, ${isBuyer ? "#0e3359 0%, #0284c7 100%" : "#b91c1c 0%, #ef4444 100%"}); color: #ffffff; padding: 14px 34px; text-decoration: none; border-radius: 8px; font-weight: 700; font-size: 15px; display: inline-block; box-shadow: 0 4px 12px rgba(14, 51, 89, 0.25);">
        ${ctaText}
      </a>
    </div>
  `;

  const text = isBuyer
    ? `مرحباً ${toName}،\n\nمرت 48 ساعة على رسالة مقدم الخدمة ${senderName} في منصة إنالة دون رد:\n\n"${messageText}"\n\nلمتابعة المحادثة:\n${chatUrl}\n\nمنصة إنالة\nhttps://enalink.sa`
    : `مرحباً ${toName}،\n\nمرت 48 ساعة على استفسار ${senderName} في منصة إنالة دون رد:\n\n"${messageText}"\n\nللرد الفوري:\n${chatUrl}\n\nمنصة إنالة\nhttps://enalink.sa`;

  return sendRawEmail({
    to,
    subject: title,
    html: wrapEmailTemplate({ title, bodyContent, previewText: preview }),
    text,
  });
};

/**
 * 11. Unanswered Message Buyer Alternatives Email — Tier 3 (72 Hours)
 */
const sendUnansweredBuyerAlternativesEmail = async ({
  to,
  toName = "عميلنا العزيز",
  sellerName = "البائع",
  missingServicesUrl = "https://enalink.sa/missing-services",
  exploreUrl = "https://enalink.sa",
}) => {
  const title = `نعتذر عن تأخر الرد — خيارات بديلة لطلبك في منصة إنالة`;
  const preview = `نعتذر لتأخر ${sellerName} في الرد، إليك حلول سريعة لإنجاز طلبك`;

  const bodyContent = `
    <h2 style="font-size: 20px; font-weight: 700; color: #0e3359; margin: 0 0 14px 0;">مرحباً ${toName}،</h2>
    <p style="font-size: 15px; line-height: 1.8; color: #334155; margin: 0 0 20px 0;">
      نعتذر منك لتأخر مقدم الخدمة (<strong>${sellerName}</strong>) في الرد على استفسارك. حرصاً منا على إنجاز أعمالك في وقت قياسي وبأعلى جودة، نضع بين يديك هذه الخيارات البديلة:
    </p>

    <div style="background-color: #f0fdf4; border-right: 4px solid #16a34a; padding: 16px 20px; border-radius: 8px; margin-bottom: 20px;">
      <h3 style="margin: 0 0 6px 0; font-size: 15px; font-weight: 700; color: #166534;">1. إضافة طلبك في قسم الطلبات غير الموجودة 📋</h3>
      <p style="margin: 0; font-size: 13.5px; color: #14532d; line-height: 1.6;">
        اطرح تفاصيل طلبك ليطّلع عليها نخبة من المستشارين والخبراء المعتمدين في المنصة ويقدموا لك عروضهم فوراً.
      </p>
      <div style="margin-top: 12px;">
        <a href="${missingServicesUrl}" target="_blank" style="color: #166534; font-weight: 700; font-size: 13.5px; text-decoration: underline;">
          طرح طلب في قسم الطلبات غير الموجودة ←
        </a>
      </div>
    </div>

    <div style="background-color: #f8fafc; border-right: 4px solid #558baf; padding: 16px 20px; border-radius: 8px; margin-bottom: 28px;">
      <h3 style="margin: 0 0 6px 0; font-size: 15px; font-weight: 700; color: #0e3359;">2. تصفح خدمات مماثلة ذات تقييمات مرتفعة 🔍</h3>
      <p style="margin: 0; font-size: 13.5px; color: #475569; line-height: 1.6;">
        يمكنك البحث بين مئات الخدمات الإدارية والاستشارية المعتمدة والتواصل مع مقدمي خدمات متاحين حالياً.
      </p>
      <div style="margin-top: 12px;">
        <a href="${exploreUrl}" target="_blank" style="color: #0e3359; font-weight: 700; font-size: 13.5px; text-decoration: underline;">
          استعراض جميع الخدمات ←
        </a>
      </div>
    </div>

    <p style="font-size: 13.5px; color: #64748b; line-height: 1.6; text-align: center;">
      فريق دعم إنالة دائماً في خدمتك لمساعدتك في الحصول على أفضل الاستشارات.
    </p>
  `;

  const text = `مرحباً ${toName}،\n\nنعتذر لتأخر ${sellerName} في الرد على استفسارك في منصة إنالة.\n\nيمكنك إضافة طلبك ليتلقى عروضاً من خبراء آخرين:\n${missingServicesUrl}\n\nأو تصفح خدمات مماثلة:\n${exploreUrl}\n\nمنصة إنالة\nhttps://enalink.sa`;

  return sendRawEmail({
    to,
    subject: title,
    html: wrapEmailTemplate({ title, bodyContent, previewText: preview }),
    text,
  });
};

module.exports = {
  wrapEmailTemplate,
  sendCommentEmail,
  sendMessageNotificationEmail,
  sendVerificationApprovalEmail,
  sendAccountVerificationEmail,
  sendMissingServiceEmail,
  sendPasswordResetEmail,
  sendServiceViewEmail,
  sendUnansweredReminder24hEmail,
  sendUnansweredReminder48hEmail,
  sendUnansweredBuyerAlternativesEmail,
  sendRawEmail,
};
