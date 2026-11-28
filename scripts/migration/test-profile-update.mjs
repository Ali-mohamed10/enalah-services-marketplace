import { getSupabaseAdmin } from "./lib/supabaseAdmin.js";

async function test() {
  const supabase = getSupabaseAdmin();
  // Find a profile by firebase_uid
  const { data, error } = await supabase
    .from("profiles")
    .select("id, email, username")
    .eq("firebase_uid", "09NN0iqFMNUSNNQWYpuLMgIz5M52")
    .single();

  console.log("Current profile in DB:", { data, error });
}

test().catch(console.error);
