import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const migrationRoot = path.resolve(__dirname, "..");

dotenv.config({ path: path.join(migrationRoot, ".env") });

let client;

/**
 * Supabase client with service role (bypasses RLS). Never expose this key in the browser.
 * @returns {import("@supabase/supabase-js").SupabaseClient}
 */
export function getSupabaseAdmin() {
  if (client) return client;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error(
      "SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required (see .env.example)",
    );
  }

  client = createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  return client;
}

/** Public object URL helper for a storage path. */
export function supabasePublicObjectUrl(bucket, objectPath) {
  const base = process.env.SUPABASE_URL?.replace(/\/$/, "");
  if (!base) throw new Error("SUPABASE_URL is required");
  const clean = String(objectPath).replace(/^\//, "");
  return `${base}/storage/v1/object/public/${bucket}/${clean}`;
}

export function getDbUrl() {
  return process.env.SUPABASE_DB_URL || null;
}
