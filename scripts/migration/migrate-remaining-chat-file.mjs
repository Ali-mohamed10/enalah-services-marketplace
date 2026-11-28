import { getStorageBucket } from "./lib/firebaseAdmin.js";
import { getSupabaseAdmin } from "./lib/supabaseAdmin.js";

const SIGNED_URL_DURATION = 60 * 60 * 24 * 365 * 5; // 5 years

async function main() {
  const bucket = getStorageBucket();
  const supabase = getSupabaseAdmin();

  const rawFbPath = "chat/C1M6wYQu5xN5a2SYskF5A4NwJlc2_OWfOj2Ni7naD7QItOwxS4eULC6j2/1786366344246_‎⁨اتفاقية منحة توليد مصادر الايراد 2026⁩.pdf";
  const file = bucket.file(rawFbPath);

  console.log("Checking file in Firebase...");
  const [exists] = await file.exists();
  console.log("Exists:", exists);
  if (!exists) {
    console.error("File not found in Firebase!");
    return;
  }

  const [buf] = await file.download();
  console.log("Downloaded buffer, size:", buf.length);

  // Clean key: strip invisible unicode marks (\u200E, \u200F, \u2066-\u2069)
  const cleanFileName = "1786366344246_agreement_revenue_grant_2026.pdf";
  const targetPath = `C1M6wYQu5xN5a2SYskF5A4NwJlc2_OWfOj2Ni7naD7QItOwxS4eULC6j2/${cleanFileName}`;

  console.log("Uploading to Supabase bucket 'chat' at:", targetPath);
  const { data, error } = await supabase.storage.from("chat").upload(targetPath, buf, {
    contentType: "application/pdf",
    upsert: true,
  });

  if (error) {
    console.error("Supabase upload error:", error);
    return;
  }
  console.log("Uploaded successfully!");

  const { data: signData, error: signErr } = await supabase.storage
    .from("chat")
    .createSignedUrl(targetPath, SIGNED_URL_DURATION);

  if (signErr) {
    console.error("Sign error:", signErr);
    return;
  }

  console.log("Created signed URL:", signData.signedUrl.slice(0, 80));

  // Update message
  const msgId = "cZe0DmloErRjzZmDL5oy";
  const { error: msgUpdErr } = await supabase
    .from("messages")
    .update({
      content: signData.signedUrl,
      file_name: "اتفاقية منحة توليد مصادر الايراد 2026.pdf",
    })
    .eq("id", msgId);

  if (msgUpdErr) {
    console.error("Message update error:", msgUpdErr);
  } else {
    console.log(`Message ${msgId} updated successfully!`);
  }
}

main().catch(console.error);
