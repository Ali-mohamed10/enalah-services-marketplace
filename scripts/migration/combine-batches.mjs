import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(__dirname, "data", "auth", "batches");

function cleanBody(filename) {
  let content = fs.readFileSync(path.join(dir, filename), "utf8");
  // remove DO $$ BEGIN and END $$;
  content = content.replace(/^DO\s+\$\$\s*BEGIN\s*/i, "").replace(/END\s+\$\$;\s*$/i, "");
  return content.trim();
}

const part1 = [cleanBody("batch_4.sql"), cleanBody("batch_5.sql"), cleanBody("batch_6.sql")].join("\n\n");
const sql1 = `DO $$\nBEGIN\n${part1}\nEND $$;`;
fs.writeFileSync(path.join(dir, "chunk_4_to_6.sql"), sql1, "utf8");

const part2 = [cleanBody("batch_7.sql"), cleanBody("batch_8.sql"), cleanBody("batch_9.sql"), cleanBody("batch_10.sql")].join("\n\n");
const sql2 = `DO $$\nBEGIN\n${part2}\nEND $$;`;
fs.writeFileSync(path.join(dir, "chunk_7_to_10.sql"), sql2, "utf8");

console.log("Chunk 4-6 size:", sql1.length);
console.log("Chunk 7-10 size:", sql2.length);
