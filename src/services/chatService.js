import { supabase } from "../lib/supabaseClient";
import { profileFromDb } from "./profileMapper";
import { sendNewMessageNotification } from "../utils/notificationUtils";

const nowIso = () => new Date().toISOString();
const newId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `msg_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

const chatService = {
  getChatId: (uid1, uid2) => [uid1, uid2].sort().join("_"),

  createChat: async (user1Id, user2Id) => {
    const chatId = chatService.getChatId(user1Id, user2Id);
    const { data: existing } = await supabase
      .from("chats")
      .select("id")
      .eq("id", chatId)
      .maybeSingle();

    if (!existing) {
      const { error } = await supabase.from("chats").insert({
        id: chatId,
        participants: [user1Id, user2Id],
        last_message: "",
        last_updated: nowIso(),
        updated_at: nowIso(),
        created_at: nowIso(),
      });
      if (error) throw error;
    }

    return chatId;
  },

  sendMessage: async (
    chatId,
    senderId,
    receiverId,
    { text = "", type = "text", content = "", fileName = "", fileSize = 0 } = {},
  ) => {
    if (!text && !content) return;

    const timestamp = nowIso();

    // Ensure the parent chat row exists BEFORE inserting into messages
    // (Required by messages.chat_id FK and messages_insert_participants RLS policy)
    const { data: existingChat, error: checkErr } = await supabase
      .from("chats")
      .select("id, participants")
      .eq("id", chatId)
      .maybeSingle();
    if (checkErr) throw checkErr;

    if (!existingChat) {
      const { error: createErr } = await supabase.from("chats").insert({
        id: chatId,
        participants: [senderId, receiverId],
        last_message: "",
        last_updated: timestamp,
        updated_at: timestamp,
        created_at: timestamp,
      });
      // Ignore duplicate key race condition if created concurrently
      if (createErr && createErr.code !== "23505") throw createErr;
    }

    // Prefer Storage URLs over huge base64; keep content as-is if already a URL
    const messageId = newId();
    const readBy = [senderId];

    const { error: msgErr } = await supabase.from("messages").insert({
      id: messageId,
      chat_id: chatId,
      sender_id: senderId,
      receiver_id: receiverId,
      text,
      type,
      content: content || null,
      file_name: fileName || null,
      file_size: fileSize || null,
      is_chunked: false,
      chunk_count: null,
      created_at: nowIso(),
      read: false,
      read_by: readBy,
    });
    if (msgErr) throw msgErr;

    let previewText = text;
    if (type === "zip") previewText = text ? "📦 " + text : "📦 ملف مضغوط";
    else if (type === "doc") previewText = text ? "📝 " + text : "📝 مستند";
    else if (type === "pdf") previewText = text ? "📄 " + text : "📄 ملف PDF";
    else if (type === "voice") previewText = "🎤 رسالة صوتية";
    else if (type === "audio") previewText = text ? "🎵 " + text : "🎵 مقطع صوتي";
    else if (type === "video") previewText = text ? "🎥 " + text : "🎥 فيديو";
    else if (type === "image") previewText = text ? "📷 " + text : "📷 صورة";

    const chatUpdatePayload = {
      last_message: previewText,
      last_message_sender_id: senderId,
      last_message_read: false,
      last_updated: nowIso(),
      updated_at: nowIso(),
      reminder_24h_sent: false,
      reminder_48h_sent: false,
      unanswered_reminder_count: 0,
    };
    if (!existingChat?.participants?.length) {
      chatUpdatePayload.participants = [senderId, receiverId];
    }

    const { error: chatErr } = await supabase
      .from("chats")
      .update(chatUpdatePayload)
      .eq("id", chatId);
    if (chatErr) throw chatErr;

    sendNewMessageNotification(
      senderId,
      receiverId,
      text || "أرسل لك ملفاً",
    ).catch((err) => console.error("Background notification error:", err));
  },

  getMessageContent: async (_chatId, messageId) => {
    const { data } = await supabase
      .from("messages")
      .select("content")
      .eq("id", messageId)
      .maybeSingle();
    return data?.content || "";
  },

  subscribeToMessages: (chatId, callback) => {
    const load = async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .eq("chat_id", chatId)
        .order("created_at", { ascending: true });
      if (error) {
        console.error(error);
        return;
      }
      callback(
        (data || []).map((row) => ({
          id: row.id,
          senderId: row.sender_id,
          receiverId: row.receiver_id,
          text: row.text,
          type: row.type,
          content: row.content,
          fileName: row.file_name,
          fileSize: row.file_size,
          isChunked: row.is_chunked,
          chunkCount: row.chunk_count,
          createdAt: row.created_at,
          read: row.read,
          readBy: row.read_by,
        })),
      );
    };

    load();
    const channel = supabase
      .channel(`messages:${chatId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "messages",
          filter: `chat_id=eq.${chatId}`,
        },
        () => load(),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },

  subscribeToUserChats: (userId, callback) => {
    const load = async () => {
      const { data, error } = await supabase
        .from("chats")
        .select("*")
        .contains("participants", [userId])
        .order("last_updated", { ascending: false });

      if (error) {
        console.error(error);
        callback([]);
        return;
      }

      const enriched = await Promise.all(
        (data || []).map(async (row) => {
          const chatItem = {
            id: row.id,
            participants: row.participants,
            lastMessage: row.last_message,
            lastMessageSenderId: row.last_message_sender_id,
            lastMessageRead: row.last_message_read,
            lastUpdated: row.last_updated,
            updatedAt: row.updated_at,
            createdAt: row.created_at,
            orderId: row.order_id,
            serviceId: row.service_id,
            serviceTitle: row.service_title,
            buyerId: row.buyer_id,
            sellerId: row.seller_id,
            amount: row.amount,
          };
          const otherUserId = chatItem.participants?.find((p) => p !== userId);
          let otherUser = null;
          if (otherUserId) {
            const { data: profile } = await supabase
              .from("profiles")
              .select("*")
              .eq("id", otherUserId)
              .maybeSingle();
            if (profile) {
              otherUser = { uid: otherUserId, ...profileFromDb(profile) };
            }
          }
          return { ...chatItem, otherUser };
        }),
      );
      callback(enriched);
    };

    load();
    const channel = supabase
      .channel(`user-chats:${userId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "chats" },
        () => load(),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },

  markMessagesAsRead: async () => {},

  markChatAsRead: async (userId, chatId) => {
    if (!userId || !chatId) return;
    await supabase.from("chat_read_state").upsert({
      user_id: userId,
      chat_id: chatId,
      last_read_at: nowIso(),
    });
  },

  markChatMessagesAsRead: async (chatId, userId) => {
    if (!chatId || !userId) return;
    try {
      // Skip updates if the chat record has not been created yet (brand-new thread)
      const { data: chatRow } = await supabase
        .from("chats")
        .select("id")
        .eq("id", chatId)
        .maybeSingle();
      if (!chatRow) return;

      const { data: unread } = await supabase
        .from("messages")
        .select("id, read_by")
        .eq("chat_id", chatId)
        .eq("receiver_id", userId)
        .eq("read", false);

      for (const msg of unread || []) {
        const readBy = Array.isArray(msg.read_by) ? [...msg.read_by] : [];
        if (!readBy.includes(userId)) readBy.push(userId);
        await supabase
          .from("messages")
          .update({ read: true, read_by: readBy })
          .eq("id", msg.id);
      }

      await supabase
        .from("chats")
        .update({
          last_message_read: true,
          updated_at: nowIso(),
        })
        .eq("id", chatId);

      await chatService.markChatAsRead(userId, chatId);
    } catch (err) {
      console.error("Error marking chat messages as read:", err);
    }
  },

  markMessageAsRead: async (chatId, messageId, userId) => {
    if (!chatId || !messageId || !userId) return;
    try {
      const { data } = await supabase
        .from("messages")
        .select("*")
        .eq("id", messageId)
        .maybeSingle();
      if (!data) return;
      const readBy = Array.isArray(data.read_by) ? [...data.read_by] : [];
      if (!readBy.includes(userId)) {
        readBy.push(userId);
        await supabase
          .from("messages")
          .update({
            read: data.receiver_id === userId || data.read,
            read_by: readBy,
          })
          .eq("id", messageId);
      }
    } catch (err) {
      console.error("Error marking message as read:", err);
    }
  },

  markAllMessagesAsRead: async (userId) => {
    try {
      const { data: chats } = await supabase
        .from("chats")
        .select("id")
        .contains("participants", [userId]);

      for (const chat of chats || []) {
        await chatService.markChatMessagesAsRead(chat.id, userId);
      }
    } catch (err) {
      console.error("Error marking all messages as read:", err);
    }
  },
};

export { chatService };
