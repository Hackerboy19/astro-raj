import "server-only";
import { db } from "@/lib/server/db";

export type Row = Record<string, unknown>;

/** Runs an admin query; returns { rows, error } so pages can render a helpful state instead of crashing. */
export async function q<T = Row>(text: string, params: unknown[] = []): Promise<{ rows: T[]; error?: string }> {
  const sql = db();
  if (!sql) return { rows: [], error: "DATABASE_URL is not configured — connect a Postgres database and run `npm run db:migrate`." };
  try {
    return { rows: (await sql.unsafe(text, params as never[])) as unknown as T[] };
  } catch (e) {
    const msg = (e as Error).message;
    return { rows: [], error: /does not exist/.test(msg) ? "Database tables are missing — run `npm run db:migrate`." : msg };
  }
}

export const fmtDateTime = (v: unknown) => (v ? new Date(v as string).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }) : "—");
export const fmtDate = (v: unknown) => (v ? new Date(v as string).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }) : "—");
