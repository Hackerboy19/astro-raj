import "server-only";
import crypto from "node:crypto";
import { db } from "./db";

/**
 * Marketing consent (DPDP Act 2023 / TRAI): opt-in only, recorded with time and source, withdrawable at any time.
 * Service messages about something the customer booked (reminders, confirmations) are not marketing.
 */
export async function recordConsent(email: string, c: { marketingEmail?: boolean; marketingWhatsapp?: boolean }, source: string) {
  const sql = db();
  if (!sql || (!c.marketingEmail && !c.marketingWhatsapp)) return;
  await sql`update customers set
      marketing_email = marketing_email or ${!!c.marketingEmail},
      marketing_whatsapp = marketing_whatsapp or ${!!c.marketingWhatsapp},
      consent_at = now(), consent_source = ${source}, unsubscribed_at = case when ${!!c.marketingEmail} then null else unsubscribed_at end,
      updated_at = now()
    where email = ${email.toLowerCase()}`;
}

const secret = () => process.env.CUSTOMER_SESSION_SECRET || process.env.ADMIN_SESSION_SECRET || "";
export const unsubscribeToken = (email: string) =>
  crypto.createHmac("sha256", "unsub:" + secret()).update(email.toLowerCase()).digest("base64url").slice(0, 32);
export const unsubscribeUrl = (email: string) => {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://astroraj.org";
  return `${base}/unsubscribe?e=${encodeURIComponent(email.toLowerCase())}&t=${unsubscribeToken(email)}`;
};
export function verifyUnsubscribe(email: string, token: string) {
  if (!secret()) return false;
  const a = Buffer.from(unsubscribeToken(email)), b = Buffer.from(token ?? "");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
export async function unsubscribe(email: string) {
  const sql = db();
  if (!sql) return false;
  await sql`update customers set marketing_email = false, marketing_whatsapp = false, unsubscribed_at = now(), updated_at = now() where email = ${email.toLowerCase()}`;
  return true;
}
