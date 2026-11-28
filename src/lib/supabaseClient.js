import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error(
    "Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY / VITE_SUPABASE_ANON_KEY. See .env.example",
  );
}

/**
 * Browser Supabase client (anon / publishable key only).
 * RLS enforces authorization — never use the service role here.
 */
export const supabase = createClient(supabaseUrl || "", supabaseKey || "", {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storage: typeof window !== "undefined" ? window.localStorage : undefined,
  },
});

// Guard Realtime channel creation: if a channel with the same topic
// already exists in the client's internal channels list, remove it first
// so that calling .on() on the returned channel never throws
// "cannot add callbacks after subscribe()".
const originalChannel = supabase.channel.bind(supabase);
supabase.channel = function (name, opts) {
  try {
    const topic = `realtime:${name}`;
    const existing = supabase.realtime?.channels?.find((c) => c.topic === topic);
    if (existing) {
      supabase.removeChannel(existing);
    }
  } catch (err) {
    console.warn("supabase.channel auto-cleanup error:", err);
  }
  return originalChannel(name, opts);
};

export function getSupabase() {
  return supabase;
}

/** Public object URL for intentionally public buckets */
export function publicStorageUrl(bucket, objectPath) {
  const base = (supabaseUrl || "").replace(/\/$/, "");
  const clean = String(objectPath).replace(/^\//, "");
  return `${base}/storage/v1/object/public/${bucket}/${clean}`;
}

/**
 * Resolve bucket + path from legacy Firebase-style path
 * e.g. profile-images/{uid}/avatar.webp
 */
export function splitStoragePath(path) {
  const clean = String(path).replace(/^\//, "");
  const slash = clean.indexOf("/");
  if (slash === -1) return { bucket: clean, objectPath: "" };
  return {
    bucket: clean.slice(0, slash),
    objectPath: clean.slice(slash + 1),
  };
}
