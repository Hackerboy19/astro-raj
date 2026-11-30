import "server-only";
import crypto from "node:crypto";
import { getCourse } from "@/lib/content";
import { absoluteUrl } from "@/lib/format";
import { C, newDoc, safe } from "./pdf";
import { db } from "./db";
import { notify } from "./notify";

export async function issueCertificate(email: string, name: string, courseSlug: string) {
  const sql = db(); if (!sql) throw new Error("Database not configured");
  const id = "AR-CERT-" + crypto.randomBytes(4).toString("hex").toUpperCase();
  const [row] = await sql<{ id: string }[]>`insert into certificates (id, email, name, course_slug) values (${id}, ${email.toLowerCase()}, ${name}, ${courseSlug})
    on conflict (email, course_slug) do update set name = excluded.name, revoked = false returning id`;
  await notify("service", { id: row.id, email, name, title: "Your Astro Raj Academy certificate", rows: [["Course", getCourse(courseSlug)?.title ?? courseSlug], ["Verify", absoluteUrl(`/certificates/${row.id}`)]] });
  return row.id;
}

export async function certificatePdf(cert: { id: string; name: string; course_slug: string; issued_at: Date }) {
  const { doc, fonts: f } = await newDoc();
  const page = doc.addPage([842, 595]);
  const { width: W, height: H } = page.getSize();
  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: C.navy });
  page.drawRectangle({ x: 24, y: 24, width: W - 48, height: H - 48, borderColor: C.gold, borderWidth: 1.5 });
  page.drawRectangle({ x: 34, y: 34, width: W - 68, height: H - 68, borderColor: C.goldDeep, borderWidth: 0.6 });
  const center = (t: string, y: number, size: number, font = f.serif, color = C.ivory) => { const s = safe(t, font); page.drawText(s, { x: (W - font.widthOfTextAtSize(s, size)) / 2, y, size, font, color }); };
  center("ASTRO RAJ VEDIC ACADEMY", H - 110, 13, f.label, C.gold);
  center("Certificate of Completion", H - 170, 42);
  center("This is to certify that", H - 225, 13, f.sans, C.gold);
  center(cert.name, H - 285, 38);
  center("has successfully completed", H - 330, 13, f.sans, C.gold);
  center(getCourse(cert.course_slug)?.title ?? cert.course_slug, H - 372, 20);
  center(`Issued ${new Date(cert.issued_at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })} · Astrologer Rajat Thakur, Rishikesh`, 120, 10, f.sans, C.ivory);
  center(`Certificate ID ${cert.id} · verify at ${absoluteUrl(`/certificates/${cert.id}`)}`, 96, 8.5, f.sans, C.gold);
  return doc.save();
}

/** Courses a student can access (paid enrolments). */
export async function enrolledCourses(email: string) {
  const sql = db(); if (!sql) return [];
  return sql<{ course_slug: string; created_at: Date }[]>`select distinct on (course_slug) course_slug, created_at from enrolments where email = ${email.toLowerCase()} and status = 'active' order by course_slug, created_at`;
}
