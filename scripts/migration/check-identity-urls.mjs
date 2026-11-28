import { getSupabaseAdmin } from "./lib/supabaseAdmin.js";

async function main() {
  const sb = getSupabaseAdmin();
  const { data: reqs } = await sb
    .from("identity_verification_requests")
    .select("id, user_id, verification_data")
    .not("verification_data", "is", null);

  let fbCount = 0;
  const list = [];
  for (const r of reqs || []) {
    const vd = r.verification_data || {};
    const url = vd.documentUrl || vd.documentBase64;
    if (url && url.includes("firebasestorage")) {
      fbCount++;
      list.push({
        id: r.id,
        userId: r.user_id,
        docUrl: url,
      });
    }
  }

  console.log(`Found ${fbCount} identity verification requests with Firebase URLs:`);
  console.log("Sample 3:", list.slice(0, 3));
}

main().catch(console.error);
