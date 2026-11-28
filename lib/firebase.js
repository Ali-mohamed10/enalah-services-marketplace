"use client";

import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import {
  getAuth,
  setPersistence,
  browserLocalPersistence,
} from "firebase/auth";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyDgQVCBtVbMtKrqB9GuxekZcoQ5On-6eEg",
  authDomain: "enalink.sa",
  databaseURL: "https://marketplace-be0c5-default-rtdb.firebaseio.com",
  projectId: "marketplace-be0c5",
  storageBucket: "marketplace-be0c5.firebasestorage.app",
  messagingSenderId: "654972226048",
  appId: "1:654972226048:web:e84131229fd4bee99b66e5",
  measurementId: "G-F71MLL41F1",
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

let auth, db, realtimeDb;

// Initialize services with error handling (only on client)
if (typeof window !== "undefined") {
  try {
    auth = getAuth(app);
    setPersistence(auth, browserLocalPersistence).catch(() => {
      // Non-fatal: fall back to default persistence
    });
  } catch (err) {
    console.error("Auth initialization failed:", err);
  }
} else {
  // Safe fallback for server-side
  auth = getAuth(app);
}

db = getFirestore(app);
realtimeDb = getDatabase(app);

export { app, auth, db, realtimeDb };
