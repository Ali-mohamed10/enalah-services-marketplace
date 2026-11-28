import { useUserOnlineStatus } from "../../hooks/useUserOnlineStatus";

/**
 * OnlineStatusIndicator Component
 * Shows a green dot for online users, gray dot for offline users
 *
 * @param {string} userId - The user's UID to monitor
 * @param {string} size - Size variant: 'sm' | 'md' | 'lg'
 */
const OnlineStatusIndicator = ({ userId, size = "md" }) => {
  const { isOnline } = useUserOnlineStatus(userId);

  const sizeClasses = {
    sm: "w-2 h-2",
    md: "w-2.5 h-2.5",
    lg: "w-3 h-3",
  };

  return (
    <div
      className={`absolute bottom-0 right-0 ${
        sizeClasses[size]
      } border-2 border-white rounded-full ${
        isOnline ? "bg-green-500" : "bg-gray-400"
      }`}
      title={isOnline ? "متصل" : "غير متصل"}
    />
  );
};

export default OnlineStatusIndicator;
