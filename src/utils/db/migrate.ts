import { readdir, readFile } from "fs/promises";
import { resolve } from "path";
import { fileURLToPath } from "url";
import { pool } from "./client.js";

const __filename = fileURLToPath(import.meta.url);
const MIGRATIONS_DIR = resolve(__filename, "../../../../supabase/migrations");

export default async function handleDatabaseMigration(): Promise<boolean> {
  const entries = await readdir(MIGRATIONS_DIR);
  const sqlFiles = entries.filter((f) => f.endsWith(".sql")).sort();

  if (sqlFiles.length === 0) {
    return false;
  }

  const client = await pool.connect();
  try {
    for (const file of sqlFiles) {
      const filePath = resolve(MIGRATIONS_DIR, file);
      const sql = await readFile(filePath, "utf-8");

      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query("COMMIT");
      } catch (err) {
        await client.query("ROLLBACK");
        return false;
      }
    }

    return true;
  } catch (err) {
    return false;
  } finally {
    client.release();
  }
}
