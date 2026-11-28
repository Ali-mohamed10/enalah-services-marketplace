const {
  sendCommentEmail,
  sendMessageNotificationEmail,
  sendVerificationApprovalEmail,
  sendAccountVerificationEmail,
  sendMissingServiceEmail,
  sendPasswordResetEmail,
  sendServiceViewEmail,
} = require("../utils/resendEmail");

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
    return res.status(405).json({ success: false, message: "Method Not Allowed" });
  }

  try {
    const { type, to, toName, data = {} } = req.body || {};

    if (!type || !to) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields: type, to",
      });
    }

    let result;

    switch (type) {
      case "comment": {
        const { commenterName = "مستخدم", commentContent, postContent, postUrl } = data;
        if (!commentContent) {
          return res.status(400).json({ success: false, message: "Missing commentContent in data" });
        }
        result = await sendCommentEmail({
          to,
          toName,
          commenterName,
          commentContent,
          postContent,
          postUrl,
        });
        break;
      }

      case "message": {
        const { senderName = "مستخدم", messageText, chatUrl } = data;
        if (!messageText) {
          return res.status(400).json({ success: false, message: "Missing messageText in data" });
        }
        result = await sendMessageNotificationEmail({
          to,
          toName,
          senderName,
          messageText,
          chatUrl,
        });
        break;
      }

      case "verification": {
        result = await sendVerificationApprovalEmail({
          to,
          toName,
        });
        break;
      }

      case "account_verification": {
        const { verificationLink } = data;
        if (!verificationLink) {
          return res.status(400).json({ success: false, message: "Missing verificationLink in data" });
        }
        result = await sendAccountVerificationEmail({
          to,
          verificationLink,
        });
        break;
      }

      case "missing_service": {
        const { sellerName, buyerName, serviceContent } = data;
        if (!serviceContent) {
          return res.status(400).json({ success: false, message: "Missing serviceContent in data" });
        }
        result = await sendMissingServiceEmail({
          to,
          sellerName,
          buyerName,
          serviceContent,
        });
        break;
      }

      case "password_reset": {
        const { resetLink } = data;
        if (!resetLink) {
          return res.status(400).json({ success: false, message: "Missing resetLink in data" });
        }
        result = await sendPasswordResetEmail({
          to,
          resetLink,
          toName,
        });
        break;
      }

      case "service_view": {
        const {
          viewerName = "مستخدم",
          viewerUsername,
          serviceTitle,
          serviceId,
          viewerProfileUrl,
        } = data;
        result = await sendServiceViewEmail({
          to,
          toName,
          viewerName,
          viewerUsername,
          serviceTitle,
          serviceId,
          viewerProfileUrl,
        });
        break;
      }

      default:
        return res.status(400).json({
          success: false,
          message: `Unknown email type: ${type}`,
        });
    }

    return res.status(200).json({
      success: true,
      message: "Email sent successfully",
      data: result,
    });
  } catch (error) {
    console.error("[send-email API] Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to send email",
    });
  }
};

module.exports = allowCors(handler);
