import { getSupabaseAdmin } from "./lib/supabaseAdmin.js";

async function main() {
  const sb = getSupabaseAdmin();
  await sb.storage.from("chat").upload("test/ping.txt", Buffer.from("ping"), { upsert: true });
  const { data, error } = await sb.storage
    .from("chat")
    .createSignedUrl("test/ping.txt", 60 * 60 * 24 * 365 * 5); // 5 years
  console.log("5 year signed URL result:", error ? error.message : data?.signedUrl);
  // cleanup test object
  await sb.storage.from("chat").remove(["test/ping.txt"]);
}

main().catch(console.error);
