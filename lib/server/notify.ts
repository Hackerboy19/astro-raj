import "server-only";
import { site } from "@/lib/content";

/**
 * Automated notifications via Resend (https://resend.com/docs/api-reference/emails/send-email).
 * Configure RESEND_API_KEY + NOTIFY_FROM (a verified sender, e.g. "Astro Raj <bookings@astroraj.org>").
 * Admin copies go to NOTIFY_ADMIN_EMAIL (defaults to the published business email).
 * Never include birth details in email bodies — they stay in the admin dashboard only.
 */
export const emailEnabled = () => Boolean(process.env.RESEND_API_KEY && process.env.NOTIFY_FROM);

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function layout(title: string, rows: [string, string][], footer = "") {
  return `<!doctype html><html><body style="margin:0;background:#0b1026;font-family:Arial,sans-serif;color:#f6f0e5">
  <div style="max-width:560px;margin:0 auto;padding:32px 24px">
    <p style="letter-spacing:4px;color:#d8b978;font-size:11px;margin:0 0 8px">ASTRO RAJ · RISHIKESH</p>
    <h1 style="font-family:Georgia,serif;font-weight:normal;font-size:26px;margin:0 0 20px">${esc(title)}</h1>
    <table style="width:100%;border-collapse:collapse;background:#121a38;border:1px solid #3a3358;border-radius:12px">
      ${rows.map(([k, v]) => `<tr><td style="padding:10px 14px;color:#b8b4c8;font-size:13px;border-bottom:1px solid #232b52">${esc(k)}</td><td style="padding:10px 14px;font-size:14px;border-bottom:1px solid #232b52">${esc(v)}</td></tr>`).join("")}
    </table>
    <p style="color:#b8b4c8;font-size:13px;line-height:1.6;margin-top:20px">${footer}</p>
    <p style="color:#b8b4c8;font-size:12px;margin-top:24px">Questions? WhatsApp ${esc(site.phone)} · ${esc(site.email)}</p>
  </div></body></html>`;
}

async function send(to: string, subject: string, html: string) {
  if (!emailEnabled()) return false;
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.NOTIFY_FROM, to: [to], subject, html }),
    });
    return r.ok;
  } catch {
    return false;
  }
}

export async function notify(kind: "booking" | "service" | "order" | "enquiry", payload: { id: string; email?: string; name: string; title: string; rows: [string, string][]; customerFooter?: string }) {
  const admin = process.env.NOTIFY_ADMIN_EMAIL || site.email;
  const jobs: Promise<boolean>[] = [send(admin, `[${kind.toUpperCase()}] ${payload.id} — ${payload.title}`, layout(`New ${kind}: ${payload.title}`, [["Reference", payload.id], ["Name", payload.name], ...payload.rows]))];
  if (payload.email) {
    jobs.push(send(payload.email, `${payload.title} — ${payload.id}`, layout(`Hari Om ${payload.name.split(" ")[0]}, ${payload.title.toLowerCase()}`, [["Reference", payload.id], ...payload.rows], payload.customerFooter ?? "")));
  }
  const results = await Promise.all(jobs);
  return results.some(Boolean);
}
