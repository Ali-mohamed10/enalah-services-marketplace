import { useState, useEffect, useCallback, useMemo } from "react";
import { subscribeToAllOnlineUsers } from "../services/firebasePresence";

/**
  * Helper to format milliseconds into human-readable Arabic duration
  * @param {number} ms - Milliseconds
  * @returns {string} Formatted duration in Arabic
  */
export const formatDurationArabic = (ms) => {
  if (!ms || ms <= 0) return "أقل من دقيقة";

  const totalMinutes = Math.floor(ms / (1000 * 60));
  if (totalMinutes < 1) return "أقل من دقيقة";
  if (totalMinutes === 1) return "دقيقة واحدة";
  if (totalMinutes === 2) return "دقيقتان";
  if (totalMinutes < 60) return `${totalMinutes} دقيقة`;

  const hours = Math.floor(totalMinutes / 60);
  const remainingMinutes = totalMinutes % 60;

  if (hours === 1) {
    return remainingMinutes > 0 ? `ساعة و ${remainingMinutes} دقيقة` : "ساعة واحدة";
  }
  if (hours === 2) {
    return remainingMinutes > 0 ? `ساعتان و ${remainingMinutes} دقيقة` : "ساعتان";
  }
  if (hours <= 10) {
    return remainingMinutes > 0 ? `${hours} ساعات و ${remainingMinutes} دقيقة` : `${hours} ساعات`;
  }

  return `${hours} ساعة`;
};

/**
  * useLivePresenceStats Hook
  * Provides real-time stats about online and daily active users across the platform.
  * Optionally accepts excludedUserIds (e.g. admin accounts) to filter out internal staff.
  *
  * @param {Set<string>|string[]} [excludedUserIds] - Set or Array of UIDs to exclude from counts.
  */
export const useLivePresenceStats = (excludedUserIds = null) => {
  const [stats, setStats] = useState({
    onlineUsersCount: 0,
    onlineUserIds: new Set(),
    dailyActiveUsersCount: 0,
    dailyActiveUserIds: new Set(),
    averageOnlineDurationMs: 0,
    statusMap: {},
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = subscribeToAllOnlineUsers((liveData) => {
      setStats(liveData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const excludedSet = useMemo(() => {
    if (!excludedUserIds) return null;
    if (excludedUserIds instanceof Set) return excludedUserIds;
    return new Set(excludedUserIds);
  }, [excludedUserIds]);

  const filteredOnlineUserIds = useMemo(() => {
    if (!excludedSet || excludedSet.size === 0) return stats.onlineUserIds;
    const filtered = new Set();
    stats.onlineUserIds.forEach((uid) => {
      if (!excludedSet.has(uid)) filtered.add(uid);
    });
    return filtered;
  }, [stats.onlineUserIds, excludedSet]);

  const filteredDailyActiveUserIds = useMemo(() => {
    if (!excludedSet || excludedSet.size === 0) return stats.dailyActiveUserIds;
    const filtered = new Set();
    stats.dailyActiveUserIds.forEach((uid) => {
      if (!excludedSet.has(uid)) filtered.add(uid);
    });
    return filtered;
  }, [stats.dailyActiveUserIds, excludedSet]);

  const isUserOnline = useCallback(
    (userId) => {
      if (!userId) return false;
      return filteredOnlineUserIds.has(userId);
    },
    [filteredOnlineUserIds]
  );

  const formattedAvgDuration = useMemo(() => {
    return formatDurationArabic(stats.averageOnlineDurationMs);
  }, [stats.averageOnlineDurationMs]);

  return {
    onlineUsersCount: filteredOnlineUserIds.size,
    onlineUserIds: filteredOnlineUserIds,
    dailyActiveUsersCount: filteredDailyActiveUserIds.size,
    dailyActiveUserIds: filteredDailyActiveUserIds,
    averageOnlineDurationMs: stats.averageOnlineDurationMs,
    formattedAvgDuration,
    statusMap: stats.statusMap,
    isUserOnline,
    loading,
  };
};

export default useLivePresenceStats;
