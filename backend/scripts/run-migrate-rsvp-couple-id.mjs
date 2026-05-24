import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import "dotenv/config";
import pg from "pg";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sqlPath = path.resolve(__dirname, "../../database/migrate_rsvp_couple_id_to_integer.sql");
const sql = fs.readFileSync(sqlPath, "utf8");

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

await pool.query(sql);
console.log("Migration applied:", sqlPath);
await pool.end();
