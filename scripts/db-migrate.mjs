#!/usr/bin/env node
// Applies db/schema.sql to DATABASE_URL (idempotent).
import fs from "node:fs/promises";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) { console.error("DATABASE_URL is not set"); process.exit(1); }
const sql = postgres(url, { ssl: url.includes("localhost") ? false : "require", max: 1, onnotice: () => {} });
const schema = await fs.readFile(new URL("../db/schema.sql", import.meta.url), "utf8");
await sql.unsafe(schema);
console.log("Schema applied ✓");
await sql.end();
