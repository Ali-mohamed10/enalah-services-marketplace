import { supabase } from "../lib/supabaseClient";

const BACKEND_URL =
  import.meta.env.VITE_BACKEND_URL || "https://backend-marketplaces.vercel.app";

/** Map email_campaigns row → legacy Firestore-shaped UI object */
function emailCampaignFromDb(row) {
  if (!row) return null;
  const meta =
    row.metadata && typeof row.metadata === "object" ? row.metadata : {};
  return {
    id: row.id,
    campaignName: meta.campaignName || row.subject || "",
    template: meta.template,
    targetAudience: row.audience || meta.targetAudience,
    discountCode: meta.discountCode,
    totalRecipients:
      meta.totalRecipients ?? meta.recipientCount ?? meta.recipient_count ?? 0,
    sentCount:
      row.sent_count ??
      meta.sentCount ??
      meta.successfulCount ??
      meta.successful_count ??
      0,
    failedCount: meta.failedCount ?? meta.failed_count ?? 0,
    createdAt: row.created_at,
    ...meta,
  };
}

/**
 * Send an email campaign via the backend serverless API
 */
export const triggerEmailCampaign = async (campaignData) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/send-campaign`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(campaignData),
    });

    const data = await response.json();
    if (!response.ok || !data.success) {
      throw new Error(data.message || "فشل إرسال الحملة");
    }

    return data;
  } catch (error) {
    console.error("Error triggering campaign:", error);
    throw error;
  }
};

/**
 * Fetch live Resend usage & monthly quota stats
 */
export const getResendUsageStats = async () => {
  const MONTHLY_LIMIT = 3000;

  try {
    const response = await fetch(`${BACKEND_URL}/api/resend-usage`, {
      method: "GET",
    });

    if (response.ok) {
      const data = await response.json();
      if (data?.success && data?.data) {
        return data.data;
      }
    }
  } catch (error) {
    console.warn("Backend resend-usage API fetch warning:", error);
  }

  // Fallback: calculate from Supabase email_campaigns if backend is offline
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const { data: rows, error } = await supabase
      .from("email_campaigns")
      .select("sent_count, metadata, created_at")
      .gte("created_at", startOfMonth);

    if (error) throw error;

    let sentThisMonth = 0;
    (rows || []).forEach((row) => {
      const meta =
        row.metadata && typeof row.metadata === "object" ? row.metadata : {};
      sentThisMonth += Number(
        row.sent_count ??
          meta.successfulCount ??
          meta.recipientCount ??
          meta.recipient_count ??
          0,
      );
    });

    const remaining = Math.max(0, MONTHLY_LIMIT - sentThisMonth);
    const percentageUsed = Math.min(
      100,
      parseFloat(((sentThisMonth / MONTHLY_LIMIT) * 100).toFixed(1)),
    );

    return {
      monthlyLimit: MONTHLY_LIMIT,
      sentThisMonth,
      remaining,
      percentageUsed,
    };
  } catch (err) {
    console.error("Error calculating Resend stats:", err);
    return {
      monthlyLimit: MONTHLY_LIMIT,
      sentThisMonth: 0,
      remaining: MONTHLY_LIMIT,
      percentageUsed: 0,
    };
  }
};

/**
 * Fetch past email campaigns from Supabase
 */
export const getPastCampaigns = async (limitCount = 20) => {
  try {
    const { data, error } = await supabase
      .from("email_campaigns")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limitCount);

    if (error) throw error;
    return (data || []).map(emailCampaignFromDb);
  } catch (error) {
    console.error("Error fetching past campaigns:", error);
    return [];
  }
};
