/**
 * Convert Firestore Timestamp / Admin Timestamp / {seconds,_seconds} → ISO string.
 * @param {unknown} value
 * @returns {string | null}
 */
export function normalizeTimestamp(value) {
  if (value == null || value === "" || value === 0) return null;

  if (typeof value === "number") {
    if (isNaN(value) || value <= 0) return null;
    const ms = value < 10000000000 ? value * 1000 : value;
    const d = new Date(ms);
    return isNaN(d.getTime()) || d.getTime() === 0 ? null : d.toISOString();
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;
    if (/^\d+$/.test(trimmed)) {
      const num = Number(trimmed);
      if (isNaN(num) || num <= 0) return null;
      const ms = num < 10000000000 ? num * 1000 : num;
      const d = new Date(ms);
      return isNaN(d.getTime()) || d.getTime() === 0 ? null : d.toISOString();
    }
    const d = new Date(trimmed);
    return isNaN(d.getTime()) || d.getTime() === 0 ? null : d.toISOString();
  }

  if (typeof value === "object") {
    if (typeof value.toDate === "function") {
      try {
        const d = value.toDate();
        return isNaN(d.getTime()) || d.getTime() === 0 ? null : d.toISOString();
      } catch {
        return null;
      }
    }
    if (typeof value.toMillis === "function") {
      try {
        const ms = value.toMillis();
        if (typeof ms === "number" && ms > 0) {
          const d = new Date(ms);
          return isNaN(d.getTime()) || d.getTime() === 0 ? null : d.toISOString();
        }
      } catch {
        return null;
      }
    }
    const seconds = value.seconds ?? value._seconds;
    const nanos = value.nanoseconds ?? value._nanoseconds ?? 0;
    if (typeof seconds === "number" && seconds > 0) {
      const d = new Date(seconds * 1000 + Math.floor(nanos / 1e6));
      return isNaN(d.getTime()) || d.getTime() === 0 ? null : d.toISOString();
    }
  }

  return null;
}

/**
 * Deep-walk object converting Firestore timestamps and stripping undefined.
 * @param {unknown} data
 * @returns {unknown}
 */
export function normalizeDoc(data) {
  if (data == null) return data;
  if (Array.isArray(data)) return data.map(normalizeDoc);
  if (typeof data !== "object") return data;

  // Detect timestamp-like plain objects
  if (
    ("seconds" in data || "_seconds" in data) &&
    Object.keys(data).length <= 3
  ) {
    const n = normalizeTimestamp(data);
    if (typeof n === "string") return n;
  }

  const out = {};
  for (const [k, v] of Object.entries(data)) {
    if (v === undefined) continue;
    out[k] = normalizeDoc(v);
  }
  return out;
}

/** camelCase → snake_case */
export function toSnake(key) {
  return String(key)
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/__/g, "_")
    .toLowerCase();
}
