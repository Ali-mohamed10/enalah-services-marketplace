/**
 * Comprehensive & Performance-Optimized Date Utilities for Enala Platform
 * Handles:
 * - ISO strings (Supabase standard: "2026-04-10T12:00:00.000Z")
 * - Firestore Timestamps ({ seconds, nanoseconds } or { _seconds, _nanoseconds })
 * - Firestore Timestamp instances with .toDate() or .toMillis()
 * - Unix timestamps (both seconds < 1e10 and milliseconds >= 1e10)
 * - Native Date objects
 * - Edge cases: null, undefined, empty strings, 0 (epoch 1970), NaN, malformed strings
 */

/**
 * Safely parse any date representation into a valid Date object.
 * Returns null if the value is missing, invalid, or represents epoch 0 (1970-01-01).
 *
 * @param {any} val
 * @returns {Date | null}
 */
export function parseDate(val) {
  if (val === null || val === undefined || val === "" || val === false) {
    return null;
  }

  // Native Date instance
  if (val instanceof Date) {
    const time = val.getTime();
    return isNaN(time) || time === 0 ? null : val;
  }

  // Firestore Timestamp instance or plain object
  if (typeof val === "object") {
    if (typeof val.toDate === "function") {
      try {
        const d = val.toDate();
        const time = d.getTime();
        return isNaN(time) || time === 0 ? null : d;
      } catch {
        return null;
      }
    }

    if (typeof val.toMillis === "function") {
      try {
        const ms = val.toMillis();
        if (typeof ms === "number" && !isNaN(ms) && ms > 0) {
          return new Date(ms);
        }
      } catch {
        return null;
      }
    }

    const sec = val.seconds ?? val._seconds;
    if (typeof sec === "number" && !isNaN(sec) && sec > 0) {
      const nano = val.nanoseconds ?? val._nanoseconds ?? 0;
      const ms = sec * 1000 + Math.floor(nano / 1000000);
      return new Date(ms);
    }
  }

  // Numeric timestamp (seconds or milliseconds)
  if (typeof val === "number") {
    if (isNaN(val) || val <= 0) return null;
    // If under 10,000,000,000 (Sat Nov 20 2286 in seconds), treat as Unix seconds
    const ms = val < 10000000000 ? val * 1000 : val;
    const d = new Date(ms);
    return isNaN(d.getTime()) || d.getTime() === 0 ? null : d;
  }

  // String (ISO, date string, or stringified number)
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (!trimmed) return null;

    // String containing only digits
    if (/^\d+$/.test(trimmed)) {
      const num = Number(trimmed);
      if (isNaN(num) || num <= 0) return null;
      const ms = num < 10000000000 ? num * 1000 : num;
      const d = new Date(ms);
      return isNaN(d.getTime()) || d.getTime() === 0 ? null : d;
    }

    const d = new Date(trimmed);
    const time = d.getTime();
    return isNaN(time) || time === 0 ? null : d;
  }

  return null;
}

/**
 * Format date to Arabic locale (ar-EG).
 * Returns fallback if date is missing/invalid.
 *
 * @param {any} val
 * @param {Intl.DateTimeFormatOptions} [options]
 * @param {string} [fallback]
 * @returns {string}
 */
export function formatDate(val, options = {}, fallback = "غير محدد") {
  const d = parseDate(val);
  if (!d) return fallback;

  const defaultOptions = {
    year: "numeric",
    month: "long",
    day: "numeric",
    ...options,
  };

  return d.toLocaleDateString("ar-EG", defaultOptions);
}

/**
 * Format date and time to Arabic locale (ar-EG).
 *
 * @param {any} val
 * @param {Intl.DateTimeFormatOptions} [options]
 * @param {string} [fallback]
 * @returns {string}
 */
export function formatDateTime(val, options = {}, fallback = "غير محدد") {
  const d = parseDate(val);
  if (!d) return fallback;

  const defaultOptions = {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    ...options,
  };

  return d.toLocaleString("ar-EG", defaultOptions);
}

/**
 * Format time only (e.g. 02:30 م).
 *
 * @param {any} val
 * @param {string} [fallback]
 * @returns {string}
 */
export function formatTime(val, fallback = "") {
  const d = parseDate(val);
  if (!d) return fallback;
  return d.toLocaleTimeString("ar-EG", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Format relative time in Arabic (e.g. منذ دقيقتين, منذ 3 ساعات, منذ يومين).
 * Falls back to formatted short date after 7 days.
 *
 * @param {any} val
 * @param {string} [fallback]
 * @returns {string}
 */
export function formatRelativeTime(val, fallback = "الآن") {
  const d = parseDate(val);
  if (!d) return fallback;

  const now = Date.now();
  const diff = now - d.getTime();

  // If timestamp is slightly in the future or under 1 minute ago
  if (diff < 60000) {
    return "الآن";
  }

  // Under 1 hour
  if (diff < 3600000) {
    const minutes = Math.floor(diff / 60000);
    if (minutes === 1) return "منذ دقيقة";
    if (minutes === 2) return "منذ دقيقتين";
    if (minutes <= 10) return `منذ ${minutes} دقائق`;
    return `منذ ${minutes} دقيقة`;
  }

  // Under 24 hours
  if (diff < 86400000) {
    const hours = Math.floor(diff / 3600000);
    if (hours === 1) return "منذ ساعة";
    if (hours === 2) return "منذ ساعتين";
    if (hours <= 10) return `منذ ${hours} ساعات`;
    return `منذ ${hours} ساعة`;
  }

  // Under 7 days
  if (diff < 604800000) {
    const days = Math.floor(diff / 86400000);
    if (days === 1) return "منذ يوم";
    if (days === 2) return "منذ يومين";
    if (days <= 10) return `منذ ${days} أيام`;
    return `منذ ${days} يوم`;
  }

  // More than 7 days: display standard short date
  return d.toLocaleDateString("ar-EG", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
