/**
 * Presence via Supabase Realtime + user_presence table.
 * Note: no native onDisconnect — heartbeat + visibility + unload mark offline.
 */
import { supabase } from "../lib/supabaseClient";

const HEARTBEAT_MS = 45_000;
const STALE_MS = 2 * 60 * 60 * 1000;

async function writePresence(userId, state) {
  const { error } = await supabase.from("user_presence").upsert(
    {
      user_id: userId,
      state,
      last_changed: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (error) console.error("Presence write error:", error);
}

/**
 * @param {string} userId
 * @returns {() => void} cleanup
 */
export const initializePresence = (userId) => {
  if (!userId) return () => {};

  let stopped = false;
  let heartbeatId = null;

  const goOnline = () => {
    if (!stopped) writePresence(userId, "online");
  };
  const goOffline = () => writePresence(userId, "offline");

  goOnline();
  heartbeatId = setInterval(goOnline, HEARTBEAT_MS);

  const onVisibility = () => {
    if (document.visibilityState === "hidden") goOffline();
    else goOnline();
  };
  document.addEventListener("visibilitychange", onVisibility);

  const onUnload = () => {
    // Best-effort; may not always flush
    navigator.sendBeacon?.(
      "", // unused — table write via sync fetch may fail on unload
    );
    goOffline();
  };
  window.addEventListener("pagehide", onUnload);

  const channel = supabase.channel(`presence-self:${userId}`);
  channel.subscribe();

  return () => {
    stopped = true;
    clearInterval(heartbeatId);
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("pagehide", onUnload);
    supabase.removeChannel(channel);
    goOffline();
  };
};

export const setUserOffline = async (userId) => {
  if (!userId) return;
  await writePresence(userId, "offline");
};

export const setUserOnline = async (userId) => {
  if (!userId) return;
  await writePresence(userId, "online");
};

/**
 * Subscribe to a user's presence row.
 * @param {string} userId
 * @param {(state: { state: string, last_changed: string }|null) => void} callback
 */
export const subscribeToUserPresence = (userId, callback) => {
  if (!userId) {
    callback(null);
    return () => {};
  }

  supabase
    .from("user_presence")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle()
    .then(({ data }) => {
      callback(normalizePresence(data));
    });

  const channel = supabase
    .channel(`presence:${userId}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "user_presence",
        filter: `user_id=eq.${userId}`,
      },
      (payload) => callback(normalizePresence(payload.new)),
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
};

function normalizePresence(row) {
  if (!row) return null;
  const last = row.last_changed ? new Date(row.last_changed).getTime() : 0;
  if (row.state === "online" && Date.now() - last > STALE_MS) {
    return { state: "offline", last_changed: row.last_changed };
  }
  return { state: row.state, last_changed: row.last_changed };
}

/** Compatibility re-exports for older import paths */
export { initializePresence as default };
