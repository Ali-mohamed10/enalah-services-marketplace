import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const migrationRoot = path.resolve(__dirname, "..");

dotenv.config({ path: path.join(migrationRoot, ".env") });

const require = createRequire(import.meta.url);
const { initializeApp, cert, getApps, getApp } = require("firebase-admin/app");
const { getAuth: fbGetAuth } = require("firebase-admin/auth");
const { getFirestore: fbGetFirestore } = require("firebase-admin/firestore");
const { getStorage } = require("firebase-admin/storage");

let app;

/**
 * Lazily initialize Firebase Admin from FIREBASE_SERVICE_ACCOUNT_PATH.
 */
export function getFirebaseApp() {
  if (app) return app;

  if (getApps().length) {
    app = getApp();
    return app;
  }

  const rawPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  if (!rawPath) {
    throw new Error(
      "FIREBASE_SERVICE_ACCOUNT_PATH is required (see .env)",
    );
  }

  const resolved = path.isAbsolute(rawPath)
    ? rawPath
    : path.resolve(migrationRoot, rawPath);

  if (!fs.existsSync(resolved)) {
    throw new Error(`Firebase service account not found: ${resolved}`);
  }

  const serviceAccount = JSON.parse(fs.readFileSync(resolved, "utf8"));
  const bucket =
    process.env.FIREBASE_STORAGE_BUCKET ||
    (serviceAccount.project_id
      ? `${serviceAccount.project_id}.firebasestorage.app`
      : undefined);

  app = initializeApp({
    credential: cert(serviceAccount),
    storageBucket: bucket,
  });

  return app;
}

export function getFirebaseAdmin() {
  return { app: getFirebaseApp() };
}

/** @returns {FirebaseFirestore.Firestore} */
export function getFirestore() {
  return fbGetFirestore(getFirebaseApp());
}

/** @returns {import("firebase-admin/auth").Auth} */
export function getAuth() {
  return fbGetAuth(getFirebaseApp());
}

/** @returns {import("@google-cloud/storage").Bucket} */
export function getStorageBucket() {
  const bucketName = process.env.FIREBASE_STORAGE_BUCKET;
  return getStorage(getFirebaseApp()).bucket(bucketName);
}

export function getMigrationRoot() {
  return migrationRoot;
}
