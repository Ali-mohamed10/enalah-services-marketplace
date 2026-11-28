import React, { createContext, useContext } from "react";
import { useMessageNotifications } from "../hooks/useMessageNotifications";
import NotificationPopup from "../Components/Notifications/NotificationPopup";
import { useNavigate } from "react-router-dom";
import { chatService } from "../services/chatService";
import { useAuth } from "./AuthContext";

const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
  const { activeNotification, closeNotification } = useMessageNotifications();
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleOpenChat = async (notification) => {
    closeNotification();

    // Handle order notifications - navigate to orders page or specific chat
    if (notification.messageType === "order") {
      if (notification.chatId) {
        navigate(`/chat/${notification.chatId}`);
      } else if (notification.orderId) {
        navigate(`/orders`);
      } else {
        navigate(`/orders`);
      }
      return;
    }

    // Handle chat notifications
    if (notification.chatId && user) {
      try {
        await chatService.markChatAsRead(user.uid, notification.chatId);
      } catch (error) {
        console.error("Error marking chat as read:", error);
      }
      navigate(`/chat/${notification.chatId}`);
    }
  };

  return (
    <NotificationContext.Provider value={{}}>
      {children}
      <NotificationPopup
        notification={activeNotification}
        onClose={closeNotification}
        onOpen={() => handleOpenChat(activeNotification)}
      />
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => useContext(NotificationContext);
