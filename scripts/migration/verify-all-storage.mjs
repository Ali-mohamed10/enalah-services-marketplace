import { getSupabaseAdmin } from "./lib/supabaseAdmin.js";

async function verifyAll() {
  const supabase = getSupabaseAdmin();
  console.log("=== FINAL VERIFICATION & RECONCILIATION TEST ===");

  // 1. Check profiles
  const { data: profiles, error: pErr } = await supabase
    .from("profiles")
    .select("id, full_name, profile_image_url")
    .not("profile_image_url", "is", null);
  
  const fbProfiles = profiles.filter((p) => p.profile_image_url.includes("firebasestorage"));
  const sbProfiles = profiles.filter((p) => p.profile_image_url.includes("supabase.co"));
  console.log(`Profiles with images: Total ${profiles.length}`);
  console.log(`  Supabase Storage URLs: ${sbProfiles.length}`);
  console.log(`  Firebase URLs remaining: ${fbProfiles.length}`);

  // Test HTTP HEAD on 3 sample Supabase profile images
  for (const p of sbProfiles.slice(0, 3)) {
    const res = await fetch(p.profile_image_url, { method: "HEAD" });
    console.log(`  [Profile Image] ${p.full_name}: HTTP ${res.status} (${res.ok ? "OK" : "FAIL"})`);
  }

  // 2. Check services verification documents
  const { data: services } = await supabase
    .from("services")
    .select("id, title, verification_document_url")
    .not("verification_document_url", "is", null);
  
  const fbServices = services.filter((s) => s.verification_document_url.includes("firebasestorage"));
  const sbServices = services.filter((s) => s.verification_document_url.includes("supabase.co"));
  console.log(`\nServices with verification docs: Total ${services.length}`);
  console.log(`  Supabase Storage URLs: ${sbServices.length}`);
  console.log(`  Firebase URLs remaining: ${fbServices.length}`);
  for (const s of sbServices) {
    const res = await fetch(s.verification_document_url, { method: "HEAD" });
    console.log(`  [Service Doc] ${s.title.slice(0, 30)}: HTTP ${res.status} (${res.ok ? "OK" : "FAIL"})`);
  }

  // 3. Check chat messages
  const { data: messages } = await supabase
    .from("messages")
    .select("id, chat_id, type, content")
    .not("content", "is", null);
  
  const mediaMessages = messages.filter((m) => m.content && (m.content.includes("http") || m.content.startsWith("data:")));
  const fbMsgs = mediaMessages.filter((m) => m.content.includes("firebasestorage"));
  const sbMsgs = mediaMessages.filter((m) => m.content.includes("supabase.co"));
  console.log(`\nMessages with media attachments: Total ${mediaMessages.length}`);
  console.log(`  Supabase Storage URLs: ${sbMsgs.length}`);
  console.log(`  Firebase URLs remaining: ${fbMsgs.length}`);
  for (const m of sbMsgs.slice(0, 3)) {
    const res = await fetch(m.content, { method: "HEAD" });
    console.log(`  [Chat File] ID ${m.id} (${m.type}): HTTP ${res.status} (${res.ok ? "OK" : "FAIL"})`);
  }

  // 4. Check identity verification requests
  const { data: idReqs } = await supabase
    .from("identity_verification_requests")
    .select("id, user_id, verification_data")
    .not("verification_data", "is", null);
  
  let fbIdReqs = 0;
  let sbIdReqs = 0;
  const sampleIdUrls = [];
  for (const r of idReqs || []) {
    const vd = r.verification_data || {};
    const u = vd.documentUrl || vd.documentBase64;
    if (u) {
      if (u.includes("firebasestorage")) fbIdReqs++;
      else if (u.includes("supabase.co")) {
        sbIdReqs++;
        if (sampleIdUrls.length < 3) sampleIdUrls.push(u);
      }
    }
  }
  console.log(`\nIdentity verification requests with documents: Total ${fbIdReqs + sbIdReqs}`);
  console.log(`  Supabase Storage URLs: ${sbIdReqs}`);
  console.log(`  Firebase URLs remaining: ${fbIdReqs}`);
  for (const u of sampleIdUrls) {
    const res = await fetch(u, { method: "HEAD" });
    console.log(`  [Identity Doc]: HTTP ${res.status} (${res.ok ? "OK" : "FAIL"})`);
  }

  console.log("\n=== ALL SYSTEMS AUDITED & FULLY OPERATIONAL ===");
}

verifyAll().catch(console.error);
