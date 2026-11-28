import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const reportsDir = path.resolve(__dirname, "..", "reports");

/**
 * Mask emails and other PII for logs / reports.
 * @param {unknown} value
 * @returns {unknown}
 */
export function maskPii(value) {
  if (value == null) return value;
  if (typeof value === "string") {
    return value
      .replace(
        /([A-Z0-9._%+-])([A-Z0-9._%+-]*)@([A-Z0-9.-]+\.[A-Z]{2,})/gi,
        (_, a, _rest, domain) => `${a}***@${domain}`,
      )
      .replace(/\+?[0-9]{8,15}/g, (m) => `${m.slice(0, 3)}***${m.slice(-2)}`);
  }
  if (Array.isArray(value)) return value.map(maskPii);
  if (typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      const key = k.toLowerCase();
      if (
        key.includes("email") ||
        key.includes("phone") ||
        key.includes("iban") ||
        key.includes("password") ||
        key.includes("salt") ||
        key.includes("token") ||
        key.includes("hash")
      ) {
        out[k] =
          typeof v === "string" && v.includes("@")
            ? maskPii(v)
            : v
              ? "[REDACTED]"
              : v;
      } else {
        out[k] = maskPii(v);
      }
    }
    return out;
  }
  return value;
}

export function safeLog(...args) {
  console.log(
    ...args.map((a) =>
      typeof a === "string" ? maskPii(a) : maskPii(a),
    ),
  );
}

/**
 * Structured migration counters + error list (PII-masked on write).
 */
export class MigrationReport {
  /**
   * @param {string} name Script / phase name
   */
  constructor(name) {
    this.name = name;
    this.startedAt = new Date().toISOString();
    this.finishedAt = null;
    this.counts = {};
    this.errors = [];
    this.warnings = [];
    this.meta = {};
  }

  /** @param {string} key @param {number} [by=1] */
  inc(key, by = 1) {
    this.counts[key] = (this.counts[key] || 0) + by;
  }

  /** @param {string} key @param {number} value */
  setCount(key, value) {
    this.counts[key] = value;
  }

  /**
   * @param {string} message
   * @param {Record<string, unknown>} [detail]
   */
  error(message, detail = {}) {
    this.errors.push({
      message: String(maskPii(message)),
      detail: maskPii(detail),
      at: new Date().toISOString(),
    });
    safeLog(`[error] ${message}`, detail);
  }

  /**
   * @param {string} message
   * @param {Record<string, unknown>} [detail]
   */
  warn(message, detail = {}) {
    this.warnings.push({
      message: String(maskPii(message)),
      detail: maskPii(detail),
      at: new Date().toISOString(),
    });
    safeLog(`[warn] ${message}`, detail);
  }

  /** @param {string} key @param {unknown} value */
  setMeta(key, value) {
    this.meta[key] = maskPii(value);
  }

  finish() {
    this.finishedAt = new Date().toISOString();
  }

  toJSON() {
    return {
      name: this.name,
      startedAt: this.startedAt,
      finishedAt: this.finishedAt,
      counts: this.counts,
      errorCount: this.errors.length,
      warningCount: this.warnings.length,
      errors: this.errors,
      warnings: this.warnings,
      meta: this.meta,
    };
  }

  /**
   * Write JSON report under scripts/migration/reports/ (PII already masked).
   * @param {string} [fileName]
   * @returns {string} Absolute path written
   */
  write(fileName) {
    this.finish();
    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
    }
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const name = fileName || `${this.name}-${stamp}.json`;
    const outPath = path.join(reportsDir, name);
    fs.writeFileSync(outPath, JSON.stringify(this.toJSON(), null, 2), "utf8");
    safeLog(`Report written: ${outPath}`);
    return outPath;
  }
}
