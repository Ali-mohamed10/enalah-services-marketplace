import { initializeApp } from "firebase/app";
import {
  getAuth,
  setPersistence,
  browserLocalPersistence,
} from "firebase/auth";
import {
  initializeFirestore,
  getFirestore,
} from "firebase/firestore";
import { getDatabase } from "firebase/database";
import { getStorage as getFirebaseStorage } from "firebase/storage";

// Determine auth domain based on current host to fix local dev iframe blocking
const currentHost = typeof window !== "undefined" ? window.location.hostname : "";
const isLocalhost = currentHost === "localhost" || currentHost === "127.0.0.1";

export const firebaseConfig = {
  apiKey: "AIzaSyDgQVCBtVbMtKrqB9GuxekZcoQ5On-6eEg",
  authDomain: isLocalhost ? "marketplace-be0c5.firebaseapp.com" : "enalink.sa",
  databaseURL: "https://marketplace-be0c5-default-rtdb.firebaseio.com",
  projectId: "marketplace-be0c5",
  storageBucket: "marketplace-be0c5.firebasestorage.app",
  messagingSenderId: "654972226048",
  appId: "1:654972226048:web:e84131229fd4bee99b66e5",
  measurementId: "G-F71MLL41F1",
};

// Initialize Firebase app once
const app = initializeApp(firebaseConfig);

/**
 * FIREBASE SERVICES
 */
const auth = getAuth(app);
setPersistence(auth, browserLocalPersistence).catch(() => {});

// Initialize Firestore with auto long-polling detection to prevent hanging in Googlebot/proxies
let db;
try {
  db = initializeFirestore(app, {
    experimentalAutoDetectLongPolling: true,
  });
} catch {
  db = getFirestore(app);
}
const realtimeDb = getDatabase(app);
const storage = getFirebaseStorage(app);

// Async helper getters for backward compatibility
export const getDb = async () => db;
export const getRealtimeDb = async () => realtimeDb;
export const getStorage = async () => storage;

export { app, auth, db, realtimeDb, storage };

