import { useState, useEffect } from "react";
import { supabase } from "../lib/supabaseClient";

const mapNotification = (row) => ({
  id: row.id,
  userId: row.user_id,
  role: row.role,
  type: row.type,
  title: row.title,
  message: row.message,
  read: row.read,
  readAt: row.read_at,
  serviceId: row.service_id,
  orderId: row.order_id,
  withdrawId: row.withdraw_id,
  viewerId: row.viewer_id,
  link: row.link,
  createdAt: row.created_at,
});

/**
 * Hook to listen for user notifications
 */
export const useNotifications = (userId) => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!userId) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    const load = async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", userId)
        .or("role.eq.user,role.is.null")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error listening to notifications:", error);
        setNotifications([]);
        setUnreadCount(0);
        return;
      }

      const list = (data || []).map(mapNotification);
      setNotifications(list);
      setUnreadCount(list.filter((n) => n.read === false || !n.read).length);
    };

    load();

    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        () => load(),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  return { notifications, unreadCount };
};

/**
 * Hook to listen for unread notifications count only
 */
export const useUnreadNotificationsCount = (userId) => {
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!userId) {
      setUnreadCount(0);
      return;
    }

    const load = async () => {
      const { count, error } = await supabase
        .from("notifications")
        .select("*", { count: "exact", head: true })
        .eq("user_id", userId)
        .or("role.eq.user,role.is.null")
        .eq("read", false);

      if (error) {
        console.error(error);
        setUnreadCount(0);
        return;
      }
      setUnreadCount(count || 0);
    };

    load();

    const channel = supabase
      .channel(`notifications-count:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        () => load(),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  return unreadCount;
};
