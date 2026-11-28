import { initializeApp, cert } from "firebase-admin/app";
import { getStorage } from "firebase-admin/storage";
import { getFirestore } from "firebase-admin/firestore";
import fs from "fs";
import path from "path";

const scratchDir = "C:/Users/Bitronex/.gemini/antigravity-ide/brain/ecdcdf64-df68-4fd7-8292-e519259b3c49/scratch";
const outDir = path.join(scratchDir, "batch_out");

const serviceAccount = JSON.parse(
  fs.readFileSync("./src/Firebase/serviceAccountKey.json", "utf8")
);

const app = initializeApp({
  credential: cert(serviceAccount),
  storageBucket: "marketplace-be0c5.firebasestorage.app",
});

const db = getFirestore(app);
const bucket = getStorage(app).bucket();

async function run() {
  const files = fs.readdirSync(outDir).filter((f) => f.endsWith(".jpg"));
  console.log(`=== Uploading ${files.length} enhanced service images to Firebase Storage & Firestore ===`);

  let completed = 0;
  const CONCURRENCY = 6;
  const queue = [...files];

  const worker = async () => {
    while (queue.length > 0) {
      const f = queue.shift();
      const serviceId = path.basename(f, ".jpg");
      const filePath = path.join(outDir, f);
      const destPath = `services/${serviceId}/cover.webp`;

      try {
        await bucket.upload(filePath, {
          destination: destPath,
          metadata: {
            contentType: "image/jpeg",
            cacheControl: "public, max-age=31536000, immutable",
          },
        });

        const publicUrl = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(
          destPath
        )}?alt=media&v=${Date.now()}`;

        await db.collection("services").doc(serviceId).update({
          coverImageUrl: publicUrl,
          coverImageBase64: publicUrl,
          updatedAt: new Date().toISOString(),
        });

        completed++;
        process.stdout.write(`\r[${completed}/${files.length}] Uploaded & Updated: ${serviceId}`);
      } catch (err) {
        console.error(`\nFailed for ${serviceId}:`, err.message);
      }
    }
  };

  const workers = Array.from({ length: CONCURRENCY }, () => worker());
  await Promise.all(workers);

  console.log(`\n\n🎉 ALL DONE! Successfully updated ${completed} of ${files.length} services!`);
  process.exit(0);
}

run().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
