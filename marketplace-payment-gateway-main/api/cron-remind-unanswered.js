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

const {
  sendUnansweredReminder24hEmail,
  sendUnansweredReminder48hEmail,
  sendUnansweredBuyerAlternativesEmail,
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
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization, X-Server-Key, X-Cron-Secret"
  );

  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }
  return await fn(req, res);
};

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Detects whether a message is purely a courtesy/gratitude/acknowledgment/closing message
 * (e.g. "شكراً لك", "بارك الله فيكم", "يعطيك العافية", "تسلم") with NO actionable questions.
 */
const isClosingOrGratitudeMessage = (text) => {
  if (!text || typeof text !== "string") return false;
  const clean = text.trim();
  if (!clean) return false;

  // 1. If it contains question marks, it's an actionable inquiry, NOT a pure closure
  if (/[؟?]/.test(clean)) return false;

  // 2. If it contains typical inquiry / request words, it's an actionable inquiry
  const questionWords = [
    /\bهل\b/, /\bكم\b/, /\bمتى\b/, /\bكيف\b/, /\bأين\b/, /\bوين\b/, /\bوش\b/, /\bإيش\b/, /\bايش\b/,
    /\bممكن\b/, /\bلو سمحت\b/, /\bلو تكرمت\b/, /\bتقدر\b/, /\bأقدر\b/, /\bاقدر\b/,
    /\bأريد\b/, /\bاريد\b/, /\bمحتاج\b/, /\bأحتاج\b/, /\bاحتاج\b/, /\bبكم\b/,
    /\bهل بالإمكان\b/, /\bمتاح\b/, /\bتفاصيل\b/, /\bاستفسار\b/, /\bمشكلة\b/, /\bتعديل\b/
  ];
  if (questionWords.some((regex) => regex.test(clean))) {
    return false;
  }

  // 3. Positive indicators of gratitude, closing, praise, or acknowledgment
  const gratitudePhrases = [
    /(?:شكراً|شكرا)/, /مشكور/, /أشكرك/, /اشكرك/, /العفو/,
    /بارك الله/, /جزاك الله/, /الله يعطيك/, /يعطيك العافية/, /الله يعافيك/,
    /سعدت بالتعامل/, /سعدت بسرعة/, /ما قصرت/, /تسلم/, /بيض الله وجهك/,
    /بالتوفيق/, /موفق/, /موفقين/, /في أمان الله/, /في حفظ الله/,
    /ألف عافية/, /تسلم يمينك/, /تمام/, /ممتاز/, /أحسنت/, /احسنت/, /سلمت/
  ];

  return gratitudePhrases.some((regex) => regex.test(clean));
};

/**
 * Main Handler: Sweeps chats for unanswered inquiries after 24h, 48h, and 72h.
 * Supports automated cron runs and manual single-chat triggering via admin dashboard.
 */
const handler = async (req, res) => {
  // Allow GET (for Vercel Cron or Health checks) and POST (for Admin Dashboard)
  if (req.method !== "GET" && req.method !== "POST") {
    return res.status(405).json({ success: false, message: "Method Not Allowed" });
  }

  const now = Date.now();
  const ONE_HOUR_MS = 60 * 60 * 1000;
  const TWENTY_FOUR_HOURS_MS = 24 * ONE_HOUR_MS;
  const FORTY_EIGHT_HOURS_MS = 48 * ONE_HOUR_MS;
  const SEVENTY_TWO_HOURS_MS = 72 * ONE_HOUR_MS;
  const SEVEN_DAYS_MS = 7 * 24 * ONE_HOUR_MS;

  // Optional manual targeting from admin dashboard: { chatId, forceTier }
  const body = req.body || {};
  const targetChatId = body.chatId || req.query.chatId || null;
  const isManualTrigger = Boolean(targetChatId);

  console.log(`[Unanswered Reminder Cron] Running at ${new Date().toISOString()}. Manual target: ${targetChatId || "ALL"}`);

  const results = {
    processed: 0,
    skipped: 0,
    sent24h: 0,
    sent48h: 0,
    sent72h: 0,
    errors: [],
  };

  try {
    let rawChats = [];

    if (USE_SUPABASE) {
      const { getSupabaseAdmin } = require("../supabase");
      const supabase = getSupabaseAdmin();

      if (targetChatId) {
        const { data: singleChat } = await supabase
          .from("chats")
          .select("*")
          .eq("id", targetChatId)
          .maybeSingle();

        if (singleChat) {
          rawChats = [singleChat];
        } else {
          return res.status(404).json({ success: false, message: "Chat not found" });
        }
      } else {
        const sevenDaysAgo = new Date(now - SEVEN_DAYS_MS);
        const { data: recentChats, error: cErr } = await supabase
          .from("chats")
          .select("*")
          .gte("last_updated", sevenDaysAgo.toISOString())
          .order("last_updated", { ascending: false })
          .limit(150);

        if (cErr) throw cErr;
        rawChats = recentChats || [];
      }
    } else if (db) {
      if (targetChatId) {
        const singleDoc = await db.collection("chats").doc(targetChatId).get();
        if (singleDoc.exists) {
          rawChats = [{ id: singleDoc.id, ...singleDoc.data(), _docRef: singleDoc.ref }];
        } else {
          return res.status(404).json({ success: false, message: "Chat not found" });
        }
      } else {
        const sevenDaysAgo = new Date(now - SEVEN_DAYS_MS);
        const snapshot = await db
          .collection("chats")
          .where("lastUpdated", ">=", sevenDaysAgo)
          .orderBy("lastUpdated", "desc")
          .limit(150)
          .get();

        rawChats = snapshot.docs.map((d) => ({ id: d.id, ...d.data(), _docRef: d.ref }));
      }
    }

    results.processed = rawChats.length;

    for (const chatItem of rawChats) {
      const chatId = chatItem.id;
      const lastMessage = chatItem.last_message || chatItem.lastMessage;
      const lastMessageSenderId = chatItem.last_message_sender_id || chatItem.lastMessageSenderId;
      const participants = chatItem.participants || [];
      const lastMessageRead = chatItem.last_message_read || chatItem.lastMessageRead;
      const reminder24hSent = chatItem.reminder_24h_sent || chatItem.reminder24hSent;
      const reminder48hSent = chatItem.reminder_48h_sent || chatItem.reminder48hSent;
      const buyerAlternativesSent = chatItem.buyer_alternatives_sent || chatItem.buyerAlternativesSent;
      const buyerId = chatItem.buyer_id || chatItem.buyerId;
      const sellerId = chatItem.seller_id || chatItem.sellerId;

      // Basic validations
      if (!lastMessage || !lastMessageSenderId || !Array.isArray(participants)) {
        results.skipped++;
        continue;
      }

      const senderId = lastMessageSenderId;
      const receiverId = participants.find((p) => p !== senderId);

      if (!receiverId) {
        results.skipped++;
        continue;
      }

      // Calculate time elapsed since last message
      let lastUpdatedMs = null;
      const rawUpdated = chatItem.last_updated || chatItem.lastUpdated || chatItem.updated_at || chatItem.updatedAt;
      if (typeof rawUpdated === "string") {
        lastUpdatedMs = new Date(rawUpdated).getTime();
      } else if (rawUpdated?.toMillis) {
        lastUpdatedMs = rawUpdated.toMillis();
      } else if (rawUpdated?.seconds) {
        lastUpdatedMs = rawUpdated.seconds * 1000;
      }

      if (!lastUpdatedMs) {
        results.skipped++;
        continue;
      }

      const timeElapsed = now - lastUpdatedMs;
      const hoursElapsed = Math.floor(timeElapsed / ONE_HOUR_MS);

      // Fetch receiver and sender data
      let receiverData = null;
      let senderData = null;

      if (USE_SUPABASE) {
        const { getSupabaseAdmin } = require("../supabase");
        const supabase = getSupabaseAdmin();
        const { data: profs } = await supabase
          .from("profiles")
          .select("id, email, full_name, username, user_type")
          .in("id", [receiverId, senderId]);

        const rProf = profs?.find((p) => p.id === receiverId);
        const sProf = profs?.find((p) => p.id === senderId);

        if (rProf) {
          receiverData = {
            email: rProf.email,
            fullName: rProf.full_name,
            username: rProf.username,
            userType: rProf.user_type,
          };
        }
        if (sProf) {
          senderData = {
            email: sProf.email,
            fullName: sProf.full_name,
            username: sProf.username,
            userType: sProf.user_type,
          };
        }
      } else if (db) {
        const [receiverSnap, senderSnap] = await Promise.all([
          db.collection("users").doc(receiverId).get(),
          db.collection("users").doc(senderId).get(),
        ]);
        receiverData = receiverSnap.exists ? receiverSnap.data() : null;
        senderData = senderSnap.exists ? senderSnap.data() : null;
      }

      if (!receiverData?.email) {
        results.skipped++;
        continue;
      }

      // Helper to update chat state
      const updateChat = async (updates) => {
        if (USE_SUPABASE) {
          const { getSupabaseAdmin } = require("../supabase");
          const supabase = getSupabaseAdmin();
          const supaFields = { updated_at: new Date().toISOString() };
          if (updates.reminder24hSent !== undefined) supaFields.reminder_24h_sent = updates.reminder24hSent;
          if (updates.reminder48hSent !== undefined) supaFields.reminder_48h_sent = updates.reminder48hSent;
          if (updates.lastMessageRead !== undefined) supaFields.last_message_read = updates.lastMessageRead;
          if (updates.unansweredReminderCount !== undefined) {
            supaFields.unanswered_reminder_count = typeof updates.unansweredReminderCount === "number" ? updates.unansweredReminderCount : 1;
          }
          await supabase.from("chats").update(supaFields).eq("id", chatId);
        } else if (chatItem._docRef) {
          await chatItem._docRef.update(updates);
        }
      };

      // Determine recipient role: "buyer" or "seller"
      const receiverUserType = receiverData?.userType || receiverData?.accountType;
      const senderUserType = senderData?.userType || senderData?.accountType;

      let recipientRole = "seller";
      if (receiverUserType === "buyer" || buyerId === receiverId) {
        recipientRole = "buyer";
      } else if (receiverUserType === "seller" || sellerId === receiverId) {
        recipientRole = "seller";
      } else if (senderUserType === "seller") {
        recipientRole = "buyer";
      } else if (senderUserType === "buyer") {
        recipientRole = "seller";
      }

      const defaultSenderName = recipientRole === "buyer" ? "مقدم الخدمة في إنالة" : "عميل في إنالة";
      const senderDisplayName = senderData?.fullName || senderData?.username || defaultSenderName;
      const receiverDisplayName = receiverData?.fullName || receiverData?.username || "مستخدم إنالة";

      // -------------------------------------------------------------
      // Mode 1: Manual Trigger (Admin clicked "تذكير") -> Always Force Send!
      // -------------------------------------------------------------
      if (isManualTrigger) {
        try {
          if (hoursElapsed >= 48) {
            await sendUnansweredReminder48hEmail({
              to: receiverData.email,
              toName: receiverDisplayName,
              senderName: senderDisplayName,
              messageText: lastMessage,
              chatUrl: `https://enalink.sa/messages`,
              role: recipientRole,
            });

            await updateChat({
              reminder48hSent: true,
              unansweredReminderCount: 2,
            });

            results.sent48h++;
            console.log(`[Manual Trigger] Force-sent 48h reminder (${recipientRole}) to ${receiverData.email}`);
          } else {
            await sendUnansweredReminder24hEmail({
              to: receiverData.email,
              toName: receiverDisplayName,
              senderName: senderDisplayName,
              messageText: lastMessage,
              chatUrl: `https://enalink.sa/messages`,
              hoursElapsed: Math.max(1, hoursElapsed),
              role: recipientRole,
            });

            await updateChat({
              reminder24hSent: true,
              unansweredReminderCount: 1,
            });

            results.sent24h++;
            console.log(`[Manual Trigger] Force-sent 24h reminder (${recipientRole}) to ${receiverData.email}`);
          }
        } catch (manualErr) {
          console.error(`Error in manual reminder:`, manualErr);
          results.errors.push({ chatId, error: manualErr.message });
        }
        continue;
      }

      // -------------------------------------------------------------
      // Mode 2: Automated Cron Sweeps (Protected by Anti-Spam Guards)
      // -------------------------------------------------------------

      // Guard 1: Smart Intent Check
      if (isClosingOrGratitudeMessage(lastMessage)) {
        console.log(`[Unanswered Reminder] Skipping chat ${chatId}: message is a courtesy/gratitude note.`);
        results.skipped++;
        continue;
      }

      // Guard 2: Read Status Check
      if (lastMessageRead === true) {
        console.log(`[Unanswered Reminder] Skipping chat ${chatId}: recipient already read the message.`);
        results.skipped++;
        continue;
      }

      // Message read check
      if (USE_SUPABASE) {
        const { getSupabaseAdmin } = require("../supabase");
        const supabase = getSupabaseAdmin();
        const { data: latestMsgs } = await supabase
          .from("messages")
          .select("id, read, created_at")
          .eq("chat_id", chatId)
          .order("created_at", { ascending: false })
          .limit(1);

        if (latestMsgs && latestMsgs.length > 0 && latestMsgs[0].read === true) {
          console.log(`[Unanswered Reminder] Skipping chat ${chatId}: latest message already read by recipient.`);
          await updateChat({ lastMessageRead: true });
          results.skipped++;
          continue;
        }
      } else if (db) {
        try {
          const latestMsgSnap = await db
            .collection("chats")
            .doc(chatId)
            .collection("messages")
            .orderBy("createdAt", "desc")
            .limit(1)
            .get();

          if (!latestMsgSnap.empty) {
            const latestMsg = latestMsgSnap.docs[0].data();
            const isRead = latestMsg.read === true || Boolean(latestMsg.readBy?.[receiverId]);
            if (isRead) {
              console.log(`[Unanswered Reminder] Skipping chat ${chatId}: latest message already read by recipient.`);
              await updateChat({ lastMessageRead: true }).catch(() => {});
              results.skipped++;
              continue;
            }
          }
        } catch (readCheckErr) {
          console.warn(`[Unanswered Reminder] Error checking read status for chat ${chatId}:`, readCheckErr.message);
        }
      }

      const eligibleFor24h = timeElapsed >= TWENTY_FOUR_HOURS_MS;
      const eligibleFor48h = timeElapsed >= FORTY_EIGHT_HOURS_MS;
      const eligibleFor72h = timeElapsed >= SEVENTY_TWO_HOURS_MS;

      const needsAction =
        (eligibleFor24h && !reminder24hSent && !eligibleFor48h) ||
        (eligibleFor48h && reminder24hSent && !reminder48hSent && !eligibleFor72h) ||
        (eligibleFor72h && reminder48hSent && !buyerAlternativesSent && recipientRole === "seller");

      if (!needsAction) {
        results.skipped++;
        continue;
      }

      // -------------------------------------------------------------
      // Tier 1: 24 Hours Reminder (Role-Aware)
      // -------------------------------------------------------------
      if (eligibleFor24h && !reminder24hSent && !eligibleFor48h) {
        try {
          await sendUnansweredReminder24hEmail({
            to: receiverData.email,
            toName: receiverDisplayName,
            senderName: senderDisplayName,
            messageText: lastMessage,
            chatUrl: `https://enalink.sa/messages`,
            hoursElapsed: Math.max(24, hoursElapsed),
            role: recipientRole,
          });

          await updateChat({
            reminder24hSent: true,
            unansweredReminderCount: 1,
          });

          results.sent24h++;
          console.log(`[Unanswered Reminder] Sent 24h reminder (${recipientRole}) for chat ${chatId} to ${receiverData.email}`);
          await delay(350);
        } catch (err24) {
          console.error(`Error sending 24h reminder for chat ${chatId}:`, err24);
          results.errors.push({ chatId, tier: "24h", error: err24.message });
        }
      }

      // -------------------------------------------------------------
      // Tier 2: 48 Hours Final Notice (Role-Aware)
      // -------------------------------------------------------------
      else if (eligibleFor48h && reminder24hSent && !reminder48hSent && !eligibleFor72h) {
        try {
          await sendUnansweredReminder48hEmail({
            to: receiverData.email,
            toName: receiverDisplayName,
            senderName: senderDisplayName,
            messageText: lastMessage,
            chatUrl: `https://enalink.sa/messages`,
            role: recipientRole,
          });

          await updateChat({
            reminder48hSent: true,
            unansweredReminderCount: 2,
          });

          results.sent48h++;
          console.log(`[Unanswered Reminder] Sent 48h reminder (${recipientRole}) for chat ${chatId} to ${receiverData.email}`);
          await delay(350);
        } catch (err48) {
          console.error(`Error sending 48h reminder for chat ${chatId}:`, err48);
          results.errors.push({ chatId, tier: "48h", error: err48.message });
        }
      }

      // -------------------------------------------------------------
      // Tier 3: 72 Hours Buyer Alternatives Retention
      // -------------------------------------------------------------
      else if (eligibleFor72h && reminder48hSent && !buyerAlternativesSent && recipientRole === "seller") {
        try {
          const buyerData = senderData;
          const sellerData = receiverData;

          if (buyerData?.email) {
            await sendUnansweredBuyerAlternativesEmail({
              to: buyerData.email,
              toName: buyerData.fullName || buyerData.username || "عميلنا العزيز",
              sellerName: sellerData?.fullName || sellerData?.username || "مقدم الخدمة",
              missingServicesUrl: "https://enalink.sa/missing-services",
              exploreUrl: "https://enalink.sa",
            });

            await updateChat({
              buyerAlternativesSent: true,
            });

            results.sent72h++;
            console.log(`[Unanswered Reminder] Sent 72h alternatives email for chat ${chatId} to buyer ${buyerData.email}`);
            await delay(350);
          }
        } catch (err72) {
          console.error(`Error sending 72h alternatives email for chat ${chatId}:`, err72);
          results.errors.push({ chatId, tier: "72h", error: err72.message });
        }
      } else {
        results.skipped++;
      }
    }

    return res.status(200).json({
      success: true,
      timestamp: new Date().toISOString(),
      results,
    });
  } catch (error) {
    console.error("[Unanswered Reminder Cron] Unhandled execution error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error during unanswered reminder sweep",
      error: error.message,
    });
  }
};

module.exports = allowCors(handler);
