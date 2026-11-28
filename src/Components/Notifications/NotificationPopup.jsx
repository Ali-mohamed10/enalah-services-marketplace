import { useEffect, useRef, useState } from "react";

/**
 * NotificationPopup — PERFORMANCE OPTIMIZED
 * Replaced framer-motion with CSS animations (saves ~37KB).
 * Replaced @mui/icons-material with inline SVGs (saves ~50KB).
 * These savings are critical because NotificationProvider loads early.
 */

/* ─── Inline SVG icons ─── */
const IconNotificationsActive = ({ style, className, fontSize }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"
    width={style?.fontSize || (fontSize === "small" ? 20 : 24)}
    height={style?.fontSize || (fontSize === "small" ? 20 : 24)}
    className={className} style={style}>
    <path d="M18 16v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2zm-6 6c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2z" />
  </svg>
);
const IconChat = ({ fontSize, className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"
    width={fontSize === "small" ? 20 : 24} height={fontSize === "small" ? 20 : 24} className={className}>
    <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z" />
  </svg>
);
const IconImage = ({ fontSize, className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"
    width={fontSize === "small" ? 20 : 24} height={fontSize === "small" ? 20 : 24} className={className}>
    <path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z" />
  </svg>
);
const IconVideocam = ({ fontSize, className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"
    width={fontSize === "small" ? 20 : 24} height={fontSize === "small" ? 20 : 24} className={className}>
    <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z" />
  </svg>
);
const IconMic = ({ fontSize, className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"
    width={fontSize === "small" ? 20 : 24} height={fontSize === "small" ? 20 : 24} className={className}>
    <path d="M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z" />
  </svg>
);
const IconDescription = ({ fontSize, className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"
    width={fontSize === "small" ? 20 : 24} height={fontSize === "small" ? 20 : 24} className={className}>
    <path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z" />
  </svg>
);
const IconAccountCircle = ({ className, style }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"
    width={style?.width || 40} height={style?.height || 40} className={className}>
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z" />
  </svg>
);

const NotificationPopup = ({ notification, onClose, onOpen }) => {
  // Track which notifications have already played sound
  const playedSoundRef = useRef(new Set());
  const autoCloseTimerRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (!notification) {
      setIsVisible(false);
      return;
    }

    // Trigger entrance animation
    requestAnimationFrame(() => {
      setIsVisible(true);
    });

    // Only play sound if this is a NEW notification (not already played)
    const notificationId =
      notification.id || `${notification.chatId}_${notification.timestamp}`;

    if (!playedSoundRef.current.has(notificationId)) {
      // Mark as played BEFORE playing to prevent race conditions
      playedSoundRef.current.add(notificationId);

      // Play notification sound
      const audio = new Audio(
        "https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3",
      );
      audio.volume = 0.5;
      audio.play().catch((e) => console.log("Audio play failed", e));
    }

    // Auto-close after 8 seconds
    if (autoCloseTimerRef.current) {
      clearTimeout(autoCloseTimerRef.current);
    }

    autoCloseTimerRef.current = setTimeout(() => {
      setIsVisible(false);
      setTimeout(onClose, 300); // Wait for exit animation
    }, 8000);

    // Cleanup timer on unmount or when notification changes
    return () => {
      if (autoCloseTimerRef.current) {
        clearTimeout(autoCloseTimerRef.current);
      }
    };
  }, [notification]); // Removed onClose from dependencies - it's stable

  if (!notification) return null;

  const { senderName, senderImage, messageType, messagePreview, chatId } =
    notification;

  const handleClick = () => {
    onOpen(chatId);
  };

  const getMessageIcon = () => {
    switch (messageType) {
      case "image":
        return <IconImage fontSize="small" className="text-blue-500" />;
      case "video":
        return <IconVideocam fontSize="small" className="text-purple-500" />;
      case "voice":
        return <IconMic fontSize="small" className="text-red-500" />;
      case "order":
        return (
          <IconNotificationsActive fontSize="small" className="text-green-500" />
        );
      case "text":
        return <IconChat fontSize="small" className="text-gray-500" />;
      default:
        return <IconDescription fontSize="small" className="text-orange-500" />;
    }
  };

  return (
    <div
      className="fixed z-50 bg-white rounded-xl shadow-lg border border-gray-100 cursor-pointer hover:shadow-xl
        top-4 left-4 right-4
        sm:top-auto sm:left-auto sm:bottom-4 sm:right-4 sm:w-80"
      style={{
        transition: "transform 0.3s ease, opacity 0.3s ease",
        transform: isVisible ? "translateY(0)" : "translateY(50px)",
        opacity: isVisible ? 1 : 0,
        pointerEvents: isVisible ? "auto" : "none",
      }}
      onClick={handleClick}
      dir="rtl"
    >
      <div className="p-4 flex items-start gap-3">
        <div className="relative shrink-0">
          {senderImage ? (
            <img
              src={senderImage}
              alt={senderName}
              loading="lazy"
              className="w-10 h-10 rounded-full object-cover border border-gray-200"
            />
          ) : (
            <IconAccountCircle
              className="text-gray-300"
              style={{ width: 40, height: 40 }}
            />
          )}
          <div className="absolute -bottom-1 -right-1 bg-blue-500 text-white rounded-full p-0.5">
            <IconNotificationsActive style={{ fontSize: 12 }} />
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-bold text-gray-900 truncate">
            {senderName}
          </h4>
          <div className="flex items-center gap-1 mt-0.5">
            {getMessageIcon()}
            <p className="text-sm text-gray-600 truncate">{messagePreview}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotificationPopup;
