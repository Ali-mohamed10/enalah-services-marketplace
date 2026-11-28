/**
 * Lazy Firebase Module Loaders
 * =============================
 * These functions dynamically import Firebase modules only when needed,
 * preventing the full Firebase SDK from being loaded on initial page render.
 *
 * Usage:
 *   const { getAuth } = await getFirebaseAuth();
 *   const { getFirestore } = await getFirebaseFirestore();
 */

// Cache promises to avoid re-importing
let authPromise = null;
let firestorePromise = null;
let databasePromise = null;
let storagePromise = null;

/**
 * Lazily load Firebase Auth module
 * @returns {Promise<typeof import("firebase/auth")>}
 */
export const getFirebaseAuth = () => {
  if (!authPromise) {
    authPromise = import("firebase/auth");
  }
  return authPromise;
};

/**
 * Lazily load Firebase Firestore module
 * @returns {Promise<typeof import("firebase/firestore")>}
 */
export const getFirebaseFirestore = () => {
  if (!firestorePromise) {
    firestorePromise = import("firebase/firestore");
  }
  return firestorePromise;
};

/**
 * Lazily load Firebase Storage module
 * @returns {Promise<typeof import("firebase/storage")>}
 */
export const getFirebaseStorage = () => {
  if (!storagePromise) {
    storagePromise = import("firebase/storage");
  }
  return storagePromise;
};

/**
 * Lazily load Firebase Realtime Database module
 * @returns {Promise<typeof import("firebase/database")>}
 */
export const getFirebaseDatabase = () => {
  if (!databasePromise) {
    databasePromise = import("firebase/database");
  }
  return databasePromise;
};
