import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(__dirname, "data", "firestore");
const files = fs.readdirSync(dir).filter(f => f.endsWith(".json"));
const counts = {};
for (const f of files) {
  try {
    const data = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    counts[f] = Array.isArray(data) ? data.length : typeof data === "object" ? Object.keys(data).length : 1;
  } catch (e) {
    counts[f] = "err";
  }
}
console.table(counts);
