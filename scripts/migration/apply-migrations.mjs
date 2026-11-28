/**
 * Apply supabase/migrations/*.sql to the linked project via SUPABASE_DB_URL (pg).
 *
 * Usage:
 *   SUPABASE_DB_URL=postgresql://... node apply-migrations.mjs
 *
 * Or set SUPABASE_DB_URL in scripts/migration/.env
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, ".env") });
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const { Client } = pg;

async function main() {
  const dbUrl = process.env.SUPABASE_DB_URL;
  if (!dbUrl) {
    console.error(
      "Missing SUPABASE_DB_URL. Dashboard → Project Settings → Database → URI",
    );
    process.exit(1);
  }

  const migrationsDir = path.resolve(
    __dirname,
    "../../supabase/migrations",
  );
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  const client = new Client({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false },
  });
  await client.connect();

  await client.query(`
    CREATE TABLE IF NOT EXISTS public.schema_migrations (
      filename TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  for (const file of files) {
    const { rows } = await client.query(
      `SELECT 1 FROM public.schema_migrations WHERE filename = $1`,
      [file],
    );
    if (rows.length) {
      console.log(`skip (already applied): ${file}`);
      continue;
    }

    const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
    console.log(`applying: ${file} ...`);
    try {
      await client.query("BEGIN");
      await client.query(sql);
      await client.query(
        `INSERT INTO public.schema_migrations (filename) VALUES ($1)`,
        [file],
      );
      await client.query("COMMIT");
      console.log(`ok: ${file}`);
    } catch (err) {
      await client.query("ROLLBACK");
      console.error(`FAILED: ${file}`, err.message);
      await client.end();
      process.exit(1);
    }
  }

  await client.end();
  console.log("All migrations applied.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
