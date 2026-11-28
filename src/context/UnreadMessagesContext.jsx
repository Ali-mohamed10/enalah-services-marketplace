import { createContext, useContext, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { chatService } from "../services/chatService";
import { supabase } from "../lib/supabaseClient";

const UnreadMessagesContext = createContext({
  unreadCount: 0,
  unreadByChat: {},
  setUnreadCount: () => {},
  setUnreadByChat: () => {},
  fetchUnreadMessages: async () => {},
  markAllAsRead: async () => {},
  markChatAsRead: async () => {},
});

function isUnreadForUser(msg, userId) {
  if (!msg || !userId) return false;
  if (msg.sender_id === "system" || msg.type === "system") return false;
  if (msg.sender_id === userId) return false;
  if (msg.read === true) return false;

  const readBy = msg.read_by;
  if (Array.isArray(readBy)) {
    if (readBy.includes(userId)) return false;
  } else if (readBy && typeof readBy === "object" && readBy[userId]) {
    return false;
  }

  return msg.receiver_id === userId && msg.read === false;
}

export const UnreadMessagesProvider = ({ children }) => {
  const { user } = useAuth();
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadByChat, setUnreadByChat] = useState({});

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      setUnreadByChat({});
      return;
    }

    const activeChatId = location.pathname.startsWith("/chat/")
      ? location.pathname.split("/chat/")[1]?.split("/")[0]
      : null;

    let cancelled = false;
    let channel = null;

    const recalc = async () => {
      const { data: chats, error } = await supabase
        .from("chats")
        .select("id")
        .contains("participants", [user.uid]);

      if (error || cancelled) {
        if (error) console.debug("Unread chats load error:", error.message);
        return;
      }

      const chatIds = (chats || []).map((c) => c.id);
      if (chatIds.length === 0) {
        setUnreadCount(0);
        setUnreadByChat({});
        return;
      }

      const { data: messages, error: msgErr } = await supabase
        .from("messages")
        .select("id, chat_id, sender_id, receiver_id, type, read, read_by")
        .eq("receiver_id", user.uid)
        .eq("read", false)
        .in("chat_id", chatIds);

      if (msgErr || cancelled) {
        if (msgErr) console.debug("Unread messages load error:", msgErr.message);
        return;
      }

      const counts = {};
      for (const id of chatIds) counts[id] = 0;

      for (const msg of messages || []) {
        if (!isUnreadForUser(msg, user.uid)) continue;
        if (msg.chat_id === activeChatId) continue;
        counts[msg.chat_id] = (counts[msg.chat_id] || 0) + 1;
      }

      if (activeChatId) counts[activeChatId] = 0;

      const total = Object.entries(counts).reduce((sum, [id, n]) => {
        if (id === activeChatId) return sum;
        return sum + n;
      }, 0);

      setUnreadByChat(counts);
      setUnreadCount(total);
    };

    recalc();

    channel = supabase
      .channel(`unread:${user.uid}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "messages" },
        () => recalc(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "chats" },
        () => recalc(),
      )
      .subscribe();

    return () => {
      cancelled = true;
      if (channel) supabase.removeChannel(channel);
    };
  }, [user, location.pathname]);

  const fetchUnreadMessages = async () => {};

  const markAllAsRead = async () => {
    if (!user) return;
    await chatService.markAllMessagesAsRead(user.uid);
  };

  const markChatAsRead = async (chatId) => {
    if (!user || !chatId) return;
    await chatService.markChatMessagesAsRead(chatId, user.uid);
  };

  return (
    <UnreadMessagesContext.Provider
      value={{
        unreadCount,
        unreadByChat,
        setUnreadCount,
        setUnreadByChat,
        fetchUnreadMessages,
        markAllAsRead,
        markChatAsRead,
      }}
    >
      {children}
    </UnreadMessagesContext.Provider>
  );
};

export const useUnreadMessages = () => useContext(UnreadMessagesContext);
