/**
 * High-performance Firestore REST Client for Fast Crawling & Bot Rendering.
 * 
 * Bypasses heavy WebSockets / WebChannel streaming which is blocked or delayed in
 * Googlebot WRS (Web Rendering Service) and strict proxies. Resolves in <100ms.
 */

const PROJECT_ID = "marketplace-be0c5";
const BASE_REST_URL = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

/**
 * Parses Firestore REST typed values into standard JS primitives/objects.
 */
export const parseFirestoreValue = (val) => {
  if (val === undefined || val === null) return null;
  if ("stringValue" in val) return val.stringValue;
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return Number(val.doubleValue);
  if ("booleanValue" in val) return Boolean(val.booleanValue);
  if ("timestampValue" in val) return val.timestampValue;
  if ("arrayValue" in val) {
    return (val.arrayValue.values || []).map(parseFirestoreValue);
  }
  if ("mapValue" in val) {
    const obj = {};
    const fields = val.mapValue.fields || {};
    for (const k in fields) {
      obj[k] = parseFirestoreValue(fields[k]);
    }
    return obj;
  }
  return null;
};

/**
 * Parses a raw Firestore REST document.
 */
export const parseFirestoreDoc = (doc, fallbackId = "") => {
  if (!doc || !doc.fields) return null;
  const id = doc.name ? doc.name.split("/").pop() : fallbackId;
  const result = { id };
  for (const [key, value] of Object.entries(doc.fields)) {
    result[key] = parseFirestoreValue(value);
  }
  return result;
};

/**
 * Checks if the current environment is a web crawler, search bot, or inspection tool.
 */
export const isCrawlerOrBot = () => {
  if (typeof navigator === "undefined") return true;
  const ua = navigator.userAgent || "";
  return /bot|google|crawler|spider|inspection|lighthouse|ptst|headless|phantom|mediapartners/i.test(ua);
};

/**
 * Fetches a single document via HTTP GET REST.
 * Fast, stateless, zero-WebSocket dependency.
 */
export const fetchDocRest = async (collectionName, docId) => {
  if (!docId || typeof docId !== "string") return null;
  try {
    const url = `${BASE_REST_URL}/${collectionName}/${docId}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const json = await res.json();
    return parseFirestoreDoc(json, docId);
  } catch (err) {
    console.warn(`[firestoreRest] Failed to fetch ${collectionName}/${docId}:`, err?.message);
    return null;
  }
};
