import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { db } from "./db";

/** Passwordless customer accounts: single-use, 20-minute email sign-in links; signed 30-day session cookie. */
const COOKIE = "ar_cust";
const TTL = 30 * 86400;
const secret = () => process.env.CUSTOMER_SESSION_SECRET || process.env.ADMIN_SESSION_SECRET || "";
const sign = (v: string) => crypto.createHmac("sha256", "cust:" + secret()).update(v).digest("base64url");
const sha = (t: string) => crypto.createHash("sha256").update(t).digest("hex");

export const accountsEnabled = () => secret().length >= 32;

export async function createLoginToken(email: string) {
  const sql = db(); if (!sql) throw new Error("Database not configured");
  const token = crypto.randomBytes(32).toString("base64url");
  await sql`insert into login_tokens (token_hash, email, expires_at) values (${sha(token)}, ${email.toLowerCase()}, now() + interval '20 minutes')`;
  return token;
}

export async function consumeLoginToken(token: string) {
  const sql = db(); if (!sql) return null;
  const [row] = await sql<{ email: string }[]>`update login_tokens set used_at = now() where token_hash = ${sha(token)} and used_at is null and expires_at > now() returning email`;
  return row?.email ?? null;
}

export async function startCustomerSession(email: string) {
  const exp = Math.floor(Date.now() / 1000) + TTL;
  const payload = `${Buffer.from(email.toLowerCase()).toString("base64url")}.${exp}`;
  (await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: TTL });
}
export async function endCustomerSession() { (await cookies()).delete(COOKIE); }

export async function currentCustomer(): Promise<string | null> {
  if (!accountsEnabled()) return null;
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [e, exp, sig] = raw.split(".");
  if (!e || !exp || !sig) return null;
  const expect = sign(`${e}.${exp}`);
  if (expect.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(expect), Buffer.from(sig)) || Number(exp) < Date.now() / 1000) return null;
  return Buffer.from(e, "base64url").toString();
}
