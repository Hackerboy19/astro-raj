import "server-only";
import postgres from "postgres";

type Sql = ReturnType<typeof postgres>;
const g = globalThis as unknown as { __astroSql?: Sql };

/** Returns a pooled Postgres client, or null when DATABASE_URL is not configured. */
export function db(): Sql | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  if (!g.__astroSql) {
    g.__astroSql = postgres(url, {
      ssl: url.includes("localhost") || url.includes("127.0.0.1") ? false : "require",
      max: 5, idle_timeout: 20, connect_timeout: 10, prepare: false, onnotice: () => {},
    });
  }
  return g.__astroSql;
}

export const hasDb = () => Boolean(process.env.DATABASE_URL);

export async function upsertCustomer(sql: Sql, c: { email: string; name: string; phone?: string; country?: string }) {
  const [row] = await sql<{ id: number }[]>`
    insert into customers (email, name, phone, country) values (${c.email.toLowerCase()}, ${c.name}, ${c.phone ?? null}, ${c.country ?? null})
    on conflict (email) do update set name = excluded.name, phone = coalesce(excluded.phone, customers.phone),
      country = coalesce(excluded.country, customers.country), updated_at = now()
    returning id`;
  return row.id;
}

export function newId(prefix: "C" | "S" | "O") {
  const t = Date.now().toString(36).toUpperCase().slice(-5);
  const r = Array.from(crypto.getRandomValues(new Uint8Array(3)), (b) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("");
  return `AR-${prefix}-${t}${r}`;
}
