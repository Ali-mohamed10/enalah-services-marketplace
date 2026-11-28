/**
 * Compatibility shim — presence now uses Supabase (see presenceService.js).
 */
export {
  initializePresence,
  setUserOffline,
  setUserOnline,
  subscribeToUserPresence,
} from "./presenceService";

import { supabase } from "../lib/supabaseClient";

const STALE_MS = 2 * 60 * 60 * 1000;
const DAU_MS = 24 * 60 * 60 * 1000;

export const getUserPresence = async (userId) => {
  const { data } = await supabase
    .from("user_presence")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  return data;
};

/** Alias used by Featured / chat UI */
export const subscribeToUserStatus = (userId, callback) => {
  if (!userId) {
    callback(null);
    return () => {};
  }

  const emit = (row) => {
    if (!row) {
      callback({ state: "offline", last_changed: null });
      return;
    }
    const last = row.last_changed ? new Date(row.last_changed).getTime() : 0;
    const state =
      row.state === "online" && Date.now() - last > STALE_MS
        ? "offline"
        : row.state;
    callback({
      state,
      last_changed: row.last_changed,
      lastChanged: row.last_changed,
    });
  };

  supabase
    .from("user_presence")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle()
    .then(({ data }) => emit(data));

  const channel = supabase
    .channel(`presence-user:${userId}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "user_presence",
        filter: `user_id=eq.${userId}`,
      },
      (payload) => emit(payload.new),
    )
    .subscribe();

  return () => supabase.removeChannel(channel);
};

export const subscribeToOnlineUsers = (callback) => {
  const load = async () => {
    const { data } = await supabase.from("user_presence").select("*");
    callback(data || []);
  };
  load();
  const channel = supabase
    .channel("presence-all")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "user_presence" },
      () => load(),
    )
    .subscribe();
  return () => supabase.removeChannel(channel);
};

/**
 * Shape expected by useLivePresenceStats:
 * { onlineUsersCount, onlineUserIds, dailyActiveUsersCount, dailyActiveUserIds, averageOnlineDurationMs, statusMap }
 */
export const subscribeToAllOnlineUsers = (callback) => {
  const compute = async () => {
    const { data } = await supabase.from("user_presence").select("*");
    const rows = data || [];
    const now = Date.now();
    const onlineUserIds = new Set();
    const dailyActiveUserIds = new Set();
    const statusMap = {};
    let onlineDurationSum = 0;
    let onlineDurationCount = 0;

    for (const row of rows) {
      const uid = row.user_id;
      const last = row.last_changed ? new Date(row.last_changed).getTime() : 0;
      const freshOnline =
        row.state === "online" && last && now - last <= STALE_MS;

      statusMap[uid] = {
        state: freshOnline ? "online" : "offline",
        last_changed: row.last_changed,
      };

      if (freshOnline) {
        onlineUserIds.add(uid);
        if (last) {
          onlineDurationSum += Math.max(0, now - last);
          onlineDurationCount += 1;
        }
      }
      if (last && now - last <= DAU_MS) {
        dailyActiveUserIds.add(uid);
      }
    }

    callback({
      onlineUsersCount: onlineUserIds.size,
      onlineUserIds,
      dailyActiveUsersCount: dailyActiveUserIds.size,
      dailyActiveUserIds,
      averageOnlineDurationMs:
        onlineDurationCount > 0
          ? onlineDurationSum / onlineDurationCount
          : 0,
      statusMap,
    });
  };

  compute();
  const channel = supabase
    .channel("presence-stats")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "user_presence" },
      () => compute(),
    )
    .subscribe();

  return () => supabase.removeChannel(channel);
};
