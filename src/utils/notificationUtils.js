import { supabase } from "../lib/supabaseClient";
import { createNotification } from "../services/firebaseService";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "https://backend-marketplaces.vercel.app";

/**
 * Helper: Sends transactional email via Backend Resend API
 * @param {Object} params - { type, to, toName, data }
 * @returns {Promise<{success: boolean, data?: any, error?: string}>}
 */
export const sendEmailViaBackend = async ({ type, to, toName, data }) => {
  if (!BACKEND_URL) {
    console.error("VITE_BACKEND_URL is not defined in environment variables.");
    return { success: false, error: "Missing backend URL" };
  }

  try {
    const response = await fetch(`${BACKEND_URL}/api/send-email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, to, toName, data }),
    });

    const result = await response.json();

    if (!response.ok) {
      console.error("[Email API Error]:", result);
      return { success: false, error: result.message || "Failed to send email" };
    }

    return { success: true, data: result.data };
  } catch (error) {
    console.error("[Email Network Error]:", error);
    return { success: false, error: error.message };
  }
};

/**
 * Sends an email notification to all sellers when a new missing service is requested.
 * Delegates to the backend Vercel Serverless Function (Resend).
 *
 * @param {Object} post - The post details (content, fullName, userId)
 * @returns {Promise<{success: boolean, sentCount?: number, failedCount?: number, error?: string}>}
 */
export const sendMissingServiceNotification = async (post) => {
  const { content, fullName, userId } = post;

  if (!BACKEND_URL) {
    console.error("VITE_BACKEND_URL is missing in .env");
    return { success: false, error: "Missing backend URL" };
  }

  console.log("Sending missing service notification via backend API (Resend)...");

  try {
    const response = await fetch(`${BACKEND_URL}/api/notify-missing-service`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content, fullName, userId }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("Backend notification API error:", data);
      return { success: false, error: data.message || "Server error" };
    }

    console.log(
      `Notification summary: ${data.sentCount} sent, ${data.failedCount} failed out of ${data.totalSellers} sellers.`
    );

    return {
      success: true,
      sentCount: data.sentCount || 0,
      failedCount: data.failedCount || 0,
    };
  } catch (error) {
    console.error("CRITICAL ERROR in sendMissingServiceNotification:", error);
    return { success: false, error: error.message };
  }
};

/**
 * Sends an email notification to the post owner when a new comment is added.
 * Prevents sending if the post owner is the one commenting.
 *
 * @param {Object} post - The original post document data (must contain id, content, authorId/userId)
 * @param {Object} comment - The comment data (userId, fullName, content)
 * @returns {Promise<{success: boolean, reason?: string, error?: string}>}
 */
export const sendCommentNotification = async (post, comment) => {
  try {
    const postOwnerId = post.authorId || post.userId;

    // Prevent self-notification
    if (!postOwnerId || postOwnerId === comment.userId) {
      console.log("Skipping email: self-comment or missing author ID.");
      return { success: true, reason: "self_comment" };
    }

    console.log(`Fetching post owner data for ID: ${postOwnerId}`);
    const { data: ownerData, error: ownerErr } = await supabase
      .from("profiles")
      .select("email, full_name, username")
      .eq("id", postOwnerId)
      .maybeSingle();

    if (ownerErr || !ownerData) {
      console.warn(`Post owner ${postOwnerId} not found.`);
      return { success: false, reason: "user_not_found" };
    }
    if (!ownerData.email) {
      console.warn(`Post owner ${postOwnerId} has no email address.`);
      return { success: false, reason: "no_email" };
    }
    ownerData.fullName = ownerData.full_name;

    // Truncate post content for preview
    const postPreview = post.content
      ? post.content.length > 80
        ? post.content.substring(0, 80) + "..."
        : post.content
      : "طلب خدمة";

    console.log(`Sending comment notification email via Resend to ${ownerData.email}...`);

    const result = await sendEmailViaBackend({
      type: "comment",
      to: ownerData.email,
      toName: ownerData.fullName || "مستخدم",
      data: {
        commenterName: comment.fullName || "مستخدم من إنالة",
        commentContent: comment.content,
        postContent: postPreview,
        postUrl: "https://enalink.sa/missing-services",
      },
    });

    if (result.success) {
      console.log(`Successfully sent comment notification to ${ownerData.email}`);
    }
    return result;
  } catch (error) {
    console.error("Critical error in sendCommentNotification:", error);
    return { success: false, error: error.message };
  }
};

/**
 * Sends an email notification when a user receives a new private message.
 * Logic: Only sends if receiver is offline and hasn't received an email in the last 2 minutes.
 *
 * @param {string} senderId - UID of the user sending the message
 * @param {string} receiverId - UID of the user receiving the message
 * @param {string} messageText - The content of the message
 */
export const sendNewMessageNotification = async (
  senderId,
  receiverId,
  messageText
) => {
  try {
    console.log(`Checking notification status for receiver: ${receiverId}`);

    const { data: receiverRow } = await supabase
      .from("profiles")
      .select("email, full_name, username")
      .eq("id", receiverId)
      .maybeSingle();

    if (!receiverRow) {
      console.warn("Receiver not found.");
      return;
    }

    const receiverData = {
      email: receiverRow.email,
      fullName: receiverRow.full_name,
      username: receiverRow.username,
    };

    const { data: presence } = await supabase
      .from("user_presence")
      .select("state")
      .eq("user_id", receiverId)
      .maybeSingle();

    if (presence?.state === "online") {
      console.log("Receiver is ONLINE. Skipping email notification.");
      return;
    }

    const { data: senderRow } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", senderId)
      .maybeSingle();
    const senderData = {
      fullName: senderRow?.full_name || "مستخدم من إنالة",
    };

    // Truncate message for preview
    const messagePreview =
      messageText.length > 100
        ? messageText.substring(0, 100) + "..."
        : messageText;

    // 5. Send Email via Backend (Resend)
    console.log(`Sending message notification via Resend to: ${receiverData.email}`);

    const result = await sendEmailViaBackend({
      type: "message",
      to: receiverData.email,
      toName: receiverData.fullName || "مستخدم",
      data: {
        senderName: senderData.fullName || "مستخدم من إنالة",
        messageText: messagePreview,
        chatUrl: "https://enalink.sa/messages",
      },
    });

    if (result.success) {
      console.log("Successfully sent message notification via Resend.");
    }
  } catch (error) {
    console.error("Error in sendNewMessageNotification:", error);
  }
};

// In-memory set to lock concurrent service view processing across the entire app
const inFlightServiceViews = new Set();

/**
 * Tracks a service view, increments the service's viewsCount atomically (with session deduplication),
 * and notifies the service owner via both in-app notification and Resend email.
 *
 * Excludes service owner and platform admins from view counts and notifications.
 *
 * @param {Object} params
 * @param {Object} params.service - The service data object (must contain id, title, userId)
 * @param {Object} params.viewerUser - Current Firebase auth user or null
 * @param {Object} params.viewerData - Current user profile data from Firestore (fullName, username)
 * @param {boolean} params.isOwner - True if current user owns this service
 * @param {boolean} params.isAdmin - True if current user is admin
 * @param {Object} [params.ownerData] - Owner profile data (containing email, fullName)
 * @returns {Promise<{ viewsCountIncremented: boolean, notificationSent: boolean }>}
 */
export const trackServiceViewAndNotify = async ({
  service,
  viewerUser,
  viewerData,
  isOwner,
  isAdmin,
  ownerData,
}) => {
  if (!service?.id || !service?.userId) {
    return { viewsCountIncremented: false, notificationSent: false };
  }

  // 1. Never notify or count owner or admin
  if (isOwner || isAdmin) {
    return { viewsCountIncremented: false, notificationSent: false };
  }

  const serviceId = service.id;
  const viewerUid = viewerUser?.uid;
  const inFlightKey = `${serviceId}_${viewerUid || "guest"}`;

  // In-flight guard: prevent concurrent execution
  if (inFlightServiceViews.has(inFlightKey)) {
    return { viewsCountIncremented: false, notificationSent: false };
  }
  inFlightServiceViews.add(inFlightKey);

  let incremented = false;
  let notified = false;

  try {
    // 2. Increment viewsCount with session deduplication
    // This prevents refresh inflation for both guests and authenticated users
    const sessionKey = `view_counted_${serviceId}`;
    if (!sessionStorage.getItem(sessionKey)) {
      sessionStorage.setItem(sessionKey, "true");
      incremented = true;

      // Increment atomic views_count in database
      try {
        await supabase.rpc("increment_service_views", {
          target_service_id: serviceId,
        });
      } catch (err) {
        console.warn("Failed to increment views_count via RPC:", err);
      }

      if (viewerUid) {
        try {
          const { data: existing } = await supabase
            .from("service_views")
            .select("view_count")
            .eq("service_id", serviceId)
            .eq("viewer_id", viewerUid)
            .maybeSingle();

          await supabase.from("service_views").upsert({
            service_id: serviceId,
            viewer_id: viewerUid,
            view_count: (existing?.view_count || 0) + 1,
            last_viewed_at: new Date().toISOString(),
          });
        } catch (viewerErr) {
          console.warn("Failed to record viewer:", viewerErr);
        }
      }
    }

    // 3. Guests (not logged in): Do not send notifications or emails
    if (!viewerUid) {
      return { viewsCountIncremented: incremented, notificationSent: false };
    }

    // 4. Cooldown Check (12-hour window per viewer per service)
    const cooldownKey = `service_view_notified_${serviceId}_${viewerUid}`;
    const lastNotified = localStorage.getItem(cooldownKey);
    const now = Date.now();
    const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;

    if (lastNotified && now - Number(lastNotified) < TWELVE_HOURS_MS) {
      // Cooldown active, skip notification & email
      return { viewsCountIncremented: incremented, notificationSent: false };
    }

    // Lock cooldown IMMEDIATELY before async operations to prevent double triggers
    localStorage.setItem(cooldownKey, String(now));

    // 5. Prepare Viewer Info
    const viewerName =
      viewerData?.fullName ||
      viewerUser.displayName ||
      viewerData?.username ||
      "مستخدم من إنالة";
    const viewerUsername = viewerData?.username || "";
    const profileLink = viewerUsername ? `/user/${viewerUsername}` : `/user/${viewerUid}`;

    await createNotification(service.userId, {
      role: "user",
      type: "service_view",
      title: "زيارة جديدة لخدمتك",
      message: `قام ${viewerName} بالاطلاع على خدمتك: "${service.title}"`,
      serviceId: service.id,
      viewerId: viewerUid,
      link: profileLink,
    });
    notified = true;

    let recipientEmail = ownerData?.email;
    let recipientName =
      ownerData?.fullName || ownerData?.username || "عزيزنا مقدم الخدمة";

    if (!recipientEmail) {
      try {
        const { data: fetchedOwner } = await supabase
          .from("profiles")
          .select("email, full_name, username")
          .eq("id", service.userId)
          .maybeSingle();
        if (fetchedOwner) {
          recipientEmail = fetchedOwner.email;
          recipientName =
            fetchedOwner.full_name ||
            fetchedOwner.username ||
            recipientName;
        }
      } catch (e) {
        console.warn("Could not fetch owner email for view notification:", e);
      }
    }

    if (recipientEmail && recipientEmail.includes("@")) {
      sendEmailViaBackend({
        type: "service_view",
        to: recipientEmail,
        toName: recipientName,
        data: {
          viewerName,
          viewerUsername,
          serviceTitle: service.title,
          serviceId: service.id,
          viewerProfileUrl: viewerUsername
            ? `https://enalink.sa/user/${viewerUsername}`
            : `https://enalink.sa/user/${viewerUser.uid}`,
        },
      }).catch((err) => {
        console.warn("Failed to send service_view email notification:", err);
      });
    }
  } catch (error) {
    console.error("Error in trackServiceViewAndNotify:", error);
  } finally {
    inFlightServiceViews.delete(inFlightKey);
  }

  return { viewsCountIncremented: incremented, notificationSent: notified };
};

