import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

/**
 * Lightweight role-based admin auth.
 *   ADMIN_PASSWORD        → role "owner" (full access incl. refunds, pricing, coupons)
 *   STAFF_PASSWORD        → role "staff" (view + update booking/order status only)
 *   ADMIN_SESSION_SECRET  → HMAC key for the session cookie (min 32 chars)
 */
export type Role = "owner" | "staff";
const COOKIE = "ar_admin";
const TTL = 12 * 3600;

const secret = () => {
  const s = process.env.ADMIN_SESSION_SECRET ?? "";
  if (s.length < 32) throw new Error("ADMIN_SESSION_SECRET must be at least 32 characters");
  return s;
};
const sign = (v: string) => crypto.createHmac("sha256", secret()).update(v).digest("base64url");
const eq = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); };

export const adminConfigured = () => Boolean(process.env.ADMIN_PASSWORD && (process.env.ADMIN_SESSION_SECRET ?? "").length >= 32);

export function checkPassword(pw: string): Role | null {
  const owner = process.env.ADMIN_PASSWORD, staff = process.env.STAFF_PASSWORD;
  if (owner && eq(pw, owner)) return "owner";
  if (staff && eq(pw, staff)) return "staff";
  return null;
}

export async function createSession(role: Role) {
  const exp = Math.floor(Date.now() / 1000) + TTL;
  const payload = `${role}.${exp}`;
  (await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: TTL });
}

export async function destroySession() { (await cookies()).delete(COOKIE); }

export async function currentRole(): Promise<Role | null> {
  if (!adminConfigured()) return null;
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [role, exp, sig] = raw.split(".");
  if (!role || !exp || !sig || !eq(sign(`${role}.${exp}`), sig)) return null;
  if (Number(exp) < Date.now() / 1000) return null;
  return role === "owner" || role === "staff" ? role : null;
}

export async function requireAdmin(): Promise<Role> {
  const role = await currentRole();
  if (!role) redirect("/admin/login");
  return role;
}
