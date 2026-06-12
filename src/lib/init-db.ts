import { readFileSync } from "fs";
import { join } from "path";
import { pool } from "./db";

let initialized = false;

export async function initializeDatabase(): Promise<void> {
  if (initialized) return;

  try {
    // Test connection first
    await pool.query("SELECT 1");
    
    // Check if tables already exist
    const checkResult = await pool.query(
      "SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'users'"
    );
    
    if (checkResult.rows.length > 0) {
      initialized = true;
      return;
    }

    const schemaPath = join(process.cwd(), "src", "sql", "schema.sql");
    const schemaSql = readFileSync(schemaPath, "utf-8");

    await pool.query(schemaSql);
    initialized = true;
    console.log("[DB] Schema initialized successfully.");
  } catch (err) {
    console.error("[DB] Schema initialization failed:", err);
    initialized = true; // Don't crash
  }
}