/**
 * Safe JSON-LD helpers for Enalah structured data.
 * Strips undefined/null/empty values and serializes without throwing.
 */

const isPlainObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

/**
 * Recursively remove null, undefined, empty strings, empty arrays, and empty objects.
 * Keeps `0` and `false` (valid JSON-LD values).
 */
export const stripEmptyJsonLd = (value) => {
  if (value === null || value === undefined) return undefined;
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length ? trimmed : undefined;
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : undefined;
  }
  if (typeof value === "boolean") return value;

  if (Array.isArray(value)) {
    const cleaned = value
      .map((item) => stripEmptyJsonLd(item))
      .filter((item) => item !== undefined);
    return cleaned.length ? cleaned : undefined;
  }

  if (isPlainObject(value)) {
    const out = {};
    for (const [key, val] of Object.entries(value)) {
      const cleaned = stripEmptyJsonLd(val);
      if (cleaned !== undefined) out[key] = cleaned;
    }
    return Object.keys(out).length ? out : undefined;
  }

  return undefined;
};

/**
 * Sanitize a schema graph for injection. Returns null if nothing usable remains.
 */
export const sanitizeJsonLd = (schema) => {
  if (!schema) return null;
  const cleaned = stripEmptyJsonLd(schema);
  if (!cleaned || typeof cleaned !== "object") return null;
  if (!cleaned["@type"] && !cleaned["@graph"]) return null;
  if (!cleaned["@context"]) {
    cleaned["@context"] = "https://schema.org";
  }
  return cleaned;
};

/**
 * Serialize JSON-LD safely. Returns null on failure (caller should skip the script tag).
 */
export const serializeJsonLd = (schema) => {
  const cleaned = sanitizeJsonLd(schema);
  if (!cleaned) return null;
  try {
    return JSON.stringify(cleaned);
  } catch {
    return null;
  }
};

/**
 * Sanitize a list of schemas, dropping invalid entries.
 */
export const sanitizeJsonLdList = (schemas) => {
  if (!schemas) return [];
  const list = Array.isArray(schemas) ? schemas : [schemas];
  return list.map(sanitizeJsonLd).filter(Boolean);
};
