import { useState, useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { chatService } from "../services/chatService";
import { subscribeToSellerIncomingOrders } from "../services/firebaseService";
import { useLocation } from "react-router-dom";
import { parseDate } from "../utils/dateUtils";

export const useMessageNotifications = () => {
  const { user } = useAuth();
  const location = useLocation();
  const [notificationQueue, setNotificationQueue] = useState([]);
  const [activeNotification, setActiveNotification] = useState(null);

  const mountTimeRef = useRef(null);
  const locationRef = useRef(location.pathname);
  const isFirstOrdersSnapshotRef = useRef(true);
  const isFirstChatsSnapshotRef = useRef(true);
  const processedUpdatesRef = useRef(new Set());
  const previousChatsRef = useRef(new Map()); // Track previous chat states to detect NEW messages
  const previousOrdersRef = useRef(new Set()); // Track previous orders to detect NEW orders

  // Initialize mount time
  useEffect(() => {
    if (!mountTimeRef.current) {
      mountTimeRef.current = Date.now();
    }
  }, []);

  // Keep locationRef in sync with current route without triggering re-subscriptions
  useEffect(() => {
    locationRef.current = location.pathname;
  }, [location.pathname]);

  // Subscribe to new incoming orders (for sellers)
  useEffect(() => {
    if (!user?.uid) {
      previousOrdersRef.current.clear();
      isFirstOrdersSnapshotRef.current = true;
      return;
    }

    const unsubscribeOrders = subscribeToSellerIncomingOrders(
      user.uid,
      (orders) => {
        const currentOrderIds = new Set(orders.map((o) => o.id));

        // Initial snapshot: populate cache only, do NOT trigger popups for existing orders
        if (isFirstOrdersSnapshotRef.current) {
          isFirstOrdersSnapshotRef.current = false;
          previousOrdersRef.current = currentOrderIds;
          return;
        }

        // Find NEW orders (exist in current but not in previous)
        orders.forEach((order) => {
          const orderId = order.id;

          // Skip if already processed
          if (previousOrdersRef.current.has(orderId)) return;

          // Skip if order was created before mount
          const orderCreatedAt = parseDate(order.createdAt)?.getTime() || Date.now();

          if (orderCreatedAt < mountTimeRef.current) {
            previousOrdersRef.current.add(orderId);
            return;
          }

          // Mark as processed
          previousOrdersRef.current.add(orderId);

          // Filter out if currently on orders page OR in chat page
          const currentPath = locationRef.current;
          const isInOrdersPage = currentPath.includes("/orders");
          const isInChatPage = /^\/chat\/[^/]+$/.test(currentPath);
          if (isInOrdersPage || isInChatPage) return;

          // Add order notification to queue
          const newNotification = {
            id: `order_${orderId}_${orderCreatedAt}`,
            orderId: orderId,
            chatId: order.chatId,
            senderName: order.buyerInfo?.fullName || "مشتري جديد",
            senderImage: order.buyerInfo?.profileImageBase64,
            messageType: "order",
            messagePreview: `طلب جديد: ${
              order.serviceInfo?.title || order.serviceTitle || "خدمة"
            } - ${order.amount} ريال`,
            timestamp: orderCreatedAt,
          };

          setNotificationQueue((prev) => [...prev, newNotification]);
        });

        // Update previous orders set
        previousOrdersRef.current = currentOrderIds;
      }
    );

    return () => {
      unsubscribeOrders();
    };
  }, [user?.uid]);

  // Subscribe to new messages in chats
  useEffect(() => {
    if (!user?.uid) {
      processedUpdatesRef.current.clear();
      previousChatsRef.current.clear();
      isFirstChatsSnapshotRef.current = true;
      return;
    }

    const unsubscribe = chatService.subscribeToUserChats(user.uid, (chats) => {
      const currentChatsMap = new Map();

      chats.forEach((chat) => {
        const rawTime = chat.lastUpdated || chat.updatedAt || chat.createdAt;
        const timestamp = parseDate(rawTime)?.getTime() || 0;

        currentChatsMap.set(chat.id, {
          lastMessage: chat.lastMessage,
          timestamp,
          lastMessageSenderId: chat.lastMessageSenderId,
        });
      });

      // Initial snapshot: populate state only, do NOT trigger popups for historical messages
      if (isFirstChatsSnapshotRef.current) {
        isFirstChatsSnapshotRef.current = false;
        previousChatsRef.current = currentChatsMap;
        return;
      }

      chats.forEach((chat) => {
        const rawTime = chat.lastUpdated || chat.updatedAt || chat.createdAt;
        const timestamp = parseDate(rawTime)?.getTime() || 0;

        // Skip if no timestamp
        if (!timestamp) return;

        // Get previous state
        const previousChat = previousChatsRef.current.get(chat.id);

        // Check if this is a NEW message (arrived after initial load and differs from previous)
        const isNewMessage =
          timestamp > mountTimeRef.current &&
          (!previousChat ||
            (chat.lastMessage !== previousChat.lastMessage &&
              timestamp > previousChat.timestamp));

        if (!isNewMessage) return;

        // Check if we already processed this specific update (deduplication)
        const updateId = `${chat.id}_${timestamp}_${chat.lastMessage}`;
        if (processedUpdatesRef.current.has(updateId)) return;

        // Mark as processed
        processedUpdatesRef.current.add(updateId);

        // Filter out own messages
        if (chat.lastMessageSenderId === user.uid) return;

        // Filter out if currently in ANY chat page
        const currentPath = locationRef.current;
        const isInChatPage = /^\/chat\/[^/]+$/.test(currentPath);
        if (isInChatPage) return;

        // Add to queue
        const newNotification = {
          id: updateId,
          chatId: chat.id,
          senderName: chat.otherUser?.fullName || "مستخدم",
          senderImage: chat.otherUser?.profileImageBase64,
          messageType: "text",
          messagePreview: chat.lastMessage || "رسالة جديدة",
          timestamp,
        };

        // Infer message type for icon
        if (chat.lastMessage?.startsWith("📷"))
          newNotification.messageType = "image";
        else if (chat.lastMessage?.startsWith("🎥"))
          newNotification.messageType = "video";
        else if (chat.lastMessage?.startsWith("🎤"))
          newNotification.messageType = "voice";
        else if (chat.lastMessage?.startsWith("🎵"))
          newNotification.messageType = "audio";
        else if (chat.lastMessage?.startsWith("📄"))
          newNotification.messageType = "pdf";
        else if (chat.lastMessage?.startsWith("📝"))
          newNotification.messageType = "doc";
        else if (chat.lastMessage?.startsWith("📦"))
          newNotification.messageType = "zip";

        setNotificationQueue((prev) => [...prev, newNotification]);
      });

      // Update previous chats map for next comparison
      previousChatsRef.current = currentChatsMap;
    });

    return () => {
      unsubscribe();
    };
  }, [user?.uid]);

  // Process Queue
  useEffect(() => {
    if (activeNotification || notificationQueue.length === 0) return;

    const nextNotification = notificationQueue[0];
    setActiveNotification(nextNotification);
    setNotificationQueue((prev) => prev.slice(1));
  }, [activeNotification, notificationQueue]);

  const closeNotification = () => {
    setActiveNotification(null);
  };

  return {
    activeNotification,
    closeNotification,
  };
};
