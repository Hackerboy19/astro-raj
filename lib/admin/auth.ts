import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/server/db";

/**
 * Role-based admin auth.
 *  • Owner bootstrap: ADMIN_PASSWORD (no email) → full access. Always works, even without a database.
 *  • Staff accounts: staff_users table (scrypt-hashed passwords, role + per-module permissions), managed in /admin/staff.
 *  • Legacy STAFF_PASSWORD → "staff" role with default staff modules.
 *  ADMIN_SESSION_SECRET signs the httpOnly session cookie.
 */
export const MODULES = [
  ["bookings", "Consultations"], ["rituals", "Pooja · Vastu · Diksha"], ["orders", "Orders"], ["payments", "Payments"], ["refunds", "Issue refunds"],
  ["customers", "Customers (CRM)"], ["enquiries", "Enquiries"], ["reports", "Kundli reports"], ["memberships", "Memberships"], ["academy", "Courses & students"],
  ["inventory", "Products & inventory"], ["pricing", "Pricing"], ["coupons", "Coupons & referrals"], ["cms", "Website content"], ["analytics", "Analytics & revenue"], ["marketing", "Marketing & segments"],
  ["staff", "Staff & permissions"], ["settings", "System"],
] as const;
export type Module = (typeof MODULES)[number][0];
export type Role = "owner" | "manager" | "staff";
export const DEFAULT_PERMS: Record<Role, Module[]> = {
  owner: MODULES.map((m) => m[0]),
  manager: MODULES.map((m) => m[0]).filter((m) => m !== "staff" && m !== "settings"),
  staff: ["bookings", "rituals", "orders", "customers", "enquiries", "reports", "academy"],
};
export type Admin = { id: number; name: string; email: string | null; role: Role; perms: Set<Module> };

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

export function hashPassword(pw: string) {
  const salt = crypto.randomBytes(16).toString("base64url");
  return `scrypt$${salt}$${crypto.scryptSync(pw, salt, 32).toString("base64url")}`;
}
function verifyHash(pw: string, stored: string) {
  const [alg, salt, hash] = stored.split("$");
  return alg === "scrypt" && eq(crypto.scryptSync(pw, salt, 32).toString("base64url"), hash);
}

/** Returns the user id (0 = owner bootstrap, -1 = legacy staff password) or null. */
export async function checkCredentials(email: string | undefined, pw: string): Promise<{ id: number; role: Role } | null> {
  if (!email) {
    if (process.env.ADMIN_PASSWORD && eq(pw, process.env.ADMIN_PASSWORD)) return { id: 0, role: "owner" };
    if (process.env.STAFF_PASSWORD && eq(pw, process.env.STAFF_PASSWORD)) return { id: -1, role: "staff" };
    return null;
  }
  const sql = db();
  if (!sql) return null;
  const [u] = await sql<{ id: number; password_hash: string; role: Role; active: boolean }[]>`select id, password_hash, role, active from staff_users where email = ${email.toLowerCase()}`;
  if (!u || !u.active || !verifyHash(pw, u.password_hash)) return null;
  await sql`update staff_users set last_login_at = now() where id = ${u.id}`;
  return { id: Number(u.id), role: u.role };
}

export async function createSession(id: number, role: Role) {
  const exp = Math.floor(Date.now() / 1000) + TTL;
  const payload = `${id}.${role}.${exp}`;
  (await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: TTL });
}
export async function destroySession() { (await cookies()).delete(COOKIE); }

export async function currentAdmin(): Promise<Admin | null> {
  if (!adminConfigured()) return null;
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const parts = raw.split(".");
  if (parts.length !== 4) return null;
  const [id, role, exp, sig] = parts;
  if (!eq(sign(`${id}.${role}.${exp}`), sig) || Number(exp) < Date.now() / 1000) return null;
  const uid = Number(id);
  if (uid === 0) return { id: 0, name: "Owner", email: null, role: "owner", perms: new Set(DEFAULT_PERMS.owner) };
  if (uid === -1) return { id: -1, name: "Staff", email: null, role: "staff", perms: new Set(DEFAULT_PERMS.staff) };
  const sql = db();
  if (!sql) return null;
  const [u] = await sql<{ name: string; email: string; role: Role; permissions: string[]; active: boolean }[]>`select name, email, role, permissions, active from staff_users where id = ${uid}`;
  if (!u || !u.active) return null;
  const perms = u.role === "owner" ? DEFAULT_PERMS.owner : (u.permissions.length ? (u.permissions as Module[]) : DEFAULT_PERMS[u.role]);
  return { id: uid, name: u.name, email: u.email, role: u.role, perms: new Set(perms) };
}

/** Back-compat helper used by older routes. */
export async function currentRole(): Promise<Role | null> { return (await currentAdmin())?.role ?? null; }

export async function requireAdmin(module?: Module): Promise<Admin> {
  const a = await currentAdmin();
  if (!a) redirect("/admin/login");
  if (module && !a.perms.has(module)) redirect("/admin?denied=" + module);
  return a;
}
