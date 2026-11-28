import { v5 as uuidv5 } from "uuid";

/**
 * Deterministic namespace for Firebase UID → Supabase auth UUID mapping.
 * Firebase Auth UIDs are not valid UUIDs; GoTrue requires UUID primary keys.
 */
export const FIREBASE_UID_NAMESPACE = "6ba7b810-9dad-11d1-80b4-00c04fd430c8";

/**
 * @param {string} firebaseUid
 * @returns {string} UUID v5 string
 */
export function mapFirebaseUidToSupabaseId(firebaseUid) {
  if (!firebaseUid) throw new Error("firebaseUid is required");
  return uuidv5(`firebase:${firebaseUid}`, FIREBASE_UID_NAMESPACE);
}

/**
 * In-memory + optional JSON map for remapping user refs during import.
 */
export class UidMapper {
  constructor() {
    /** @type {Map<string, string>} */
    this.firebaseToSupabase = new Map();
  }

  /**
   * @param {string} firebaseUid
   * @returns {string}
   */
  ensure(firebaseUid) {
    if (!firebaseUid) return firebaseUid;
    if (this.firebaseToSupabase.has(firebaseUid)) {
      return this.firebaseToSupabase.get(firebaseUid);
    }
    const id = mapFirebaseUidToSupabaseId(firebaseUid);
    this.firebaseToSupabase.set(firebaseUid, id);
    return id;
  }

  /**
   * Remap a field that may be a Firebase UID (or leave non-UID strings alone).
   * @param {unknown} value
   * @param {Set<string>} knownFirebaseUids
   */
  remapIfUid(value, knownFirebaseUids) {
    if (typeof value !== "string") return value;
    if (knownFirebaseUids.has(value) || this.firebaseToSupabase.has(value)) {
      return this.ensure(value);
    }
    return value;
  }

  /**
   * Remap users in an array of participant IDs.
   * @param {unknown} arr
   * @param {Set<string>} knownFirebaseUids
   */
  remapArray(arr, knownFirebaseUids) {
    if (!Array.isArray(arr)) return arr;
    return arr.map((v) => this.remapIfUid(v, knownFirebaseUids));
  }

  toJSON() {
    return Object.fromEntries(this.firebaseToSupabase);
  }

  loadJSON(obj) {
    if (!obj || typeof obj !== "object") return;
    for (const [k, v] of Object.entries(obj)) {
      this.firebaseToSupabase.set(k, v);
    }
  }
}
