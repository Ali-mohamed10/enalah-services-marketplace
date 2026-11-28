import { initializeApp, cert } from "firebase-admin/app";
import { getStorage } from "firebase-admin/storage";
import { getFirestore } from "firebase-admin/firestore";
import fs from "fs";
import path from "path";
import https from "https";
import http from "http";
import { execSync } from "child_process";

const scratchDir = "C:/Users/Bitronex/.gemini/antigravity-ide/brain/ecdcdf64-df68-4fd7-8292-e519259b3c49/scratch";
const inDir = path.join(scratchDir, "batch_in");
const outDir = path.join(scratchDir, "batch_out");

if (!fs.existsSync(inDir)) fs.mkdirSync(inDir, { recursive: true });
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

const serviceAccount = JSON.parse(
  fs.readFileSync("./src/Firebase/serviceAccountKey.json", "utf8")
);

const app = initializeApp({
  credential: cert(serviceAccount),
  storageBucket: "marketplace-be0c5.firebasestorage.app",
});

const db = getFirestore(app);
const bucket = getStorage(app).bucket();

const downloadFile = (url, dest) => {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    const client = url.startsWith("https") ? https : http;
    client
      .get(url, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          downloadFile(res.headers.location, dest).then(resolve).catch(reject);
          return;
        }
        res.pipe(file);
        file.on("finish", () => {
          file.close(resolve);
        });
      })
      .on("error", (err) => {
        fs.unlink(dest, () => {});
        reject(err);
      });
  });
};

async function run() {
  console.log("=== STEP 1: Fetching all services from Firestore ===");
  const snap = await db.collection("services").get();
  console.log(`Found ${snap.docs.length} services.`);

  console.log("\n=== STEP 2: Downloading service cover images ===");
  let downloadCount = 0;
  for (let i = 0; i < snap.docs.length; i++) {
    const doc = snap.docs[i];
    const data = doc.data();
    const url = data.coverImageUrl || data.coverImageBase64;
    const dest = path.join(inDir, `${doc.id}.bin`);

    if (url && url.startsWith("http")) {
      if (fs.existsSync(dest) && fs.statSync(dest).size > 1000) {
        downloadCount++;
        process.stdout.write(`\rCached ${downloadCount}/${snap.docs.length}`);
        continue;
      }
      try {
        await downloadFile(url, dest);
        downloadCount++;
        process.stdout.write(`\rDownloaded ${downloadCount}/${snap.docs.length}`);
      } catch (err) {
        console.error(`\nFailed to download ${doc.id}:`, err.message);
      }
    }
  }
  console.log(`\nSuccessfully downloaded ${downloadCount} images.`);

  console.log("\n=== STEP 3: Running PowerShell HighQuality Upscale & Sharpen ===");
  const psScript = path.join(scratchDir, "process_batch.ps1");
  try {
    const output = execSync(
      `powershell -ExecutionPolicy Bypass -File "${psScript}"`,
      { encoding: "utf8", maxBuffer: 10 * 1024 * 1024 }
    );
    console.log(output);
  } catch (err) {
    console.error("PowerShell processing error:", err.stdout || err.message);
    process.exit(1);
  }

  console.log("\n=== STEP 4: Uploading enhanced images to Firebase Storage & Firestore ===");
  const processedFiles = fs.readdirSync(outDir).filter((f) => f.endsWith(".jpg"));
  console.log(`Found ${processedFiles.length} enhanced images to upload.`);

  let uploadCount = 0;
  for (const f of processedFiles) {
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
      )}?alt=media&t=${Date.now()}`;

      await db.collection("services").doc(serviceId).update({
        coverImageUrl: publicUrl,
        coverImageBase64: publicUrl,
        updatedAt: new Date().toISOString(),
      });

      uploadCount++;
      process.stdout.write(`\rUploaded & Updated ${uploadCount}/${processedFiles.length}`);
    } catch (err) {
      console.error(`\nFailed to upload for ${serviceId}:`, err.message);
    }
  }

  console.log(`\n\n🎉 ALL DONE! Successfully enhanced and updated ${uploadCount} services!`);
  process.exit(0);
}

run().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
