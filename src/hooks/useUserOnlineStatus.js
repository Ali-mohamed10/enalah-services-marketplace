import { useState, useEffect } from "react";
import { subscribeToUserStatus } from "../services/firebasePresence";

/**
 * Custom React Hook to monitor a user's online status
 *
 * @param {string} userId - The user's UID to monitor
 * @returns {{
 *   isOnline: boolean,
 *   lastChanged: number,
 *   state: 'online' | 'offline'
 * }}
 *
 * @example
 * const { isOnline, lastChanged } = useUserOnlineStatus(otherUser.id);
 *
 * return (
 *   <div>
 *     {isOnline ? (
 *       <span className="online-indicator">🟢 Online</span>
 *     ) : (
 *       <span className="offline-indicator">⚫ Offline</span>
 *     )}
 *   </div>
 * );
 */
export const useUserOnlineStatus = (userId) => {
  const [status, setStatus] = useState({
    state: "offline",
    last_changed: null,
  });

  useEffect(() => {
    // Don't subscribe if no userId
    if (!userId) {
      setStatus({
        state: "offline",
        last_changed: Date.now(),
      });
      return;
    }

    // Subscribe to user's status changes
    const unsubscribe = subscribeToUserStatus(userId, (newStatus) => {
      setStatus(newStatus);
    });

    // Cleanup subscription on unmount or userId change
    return () => {
      unsubscribe();
    };
  }, [userId]);

  return {
    isOnline: status.state === "online",
    lastChanged: status.last_changed,
    state: status.state,
  };
};
