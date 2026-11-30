import "server-only";
import crypto from "node:crypto";
import { PDFDocument } from "pdf-lib";
import { calculateChart, NAKSHATRAS, SIGNS, SIGNS_SA, type ChartResult } from "@/lib/kundli/engine";
import { C, drawChart, footer, header, newDoc, positionsTable, safe } from "./pdf";
import { db } from "./db";
import { notify } from "./notify";
import { absoluteUrl } from "@/lib/format";

export type BirthInput = { name: string; date: string; time?: string; unsure?: boolean; place: { label: string; latitude: number; longitude: number; timezone: string } };

const DISCLAIMER = "Automated calculation: astronomy-engine positions (≈1 arc-minute), sidereal Lahiri ayanamsa, mean lunar nodes, whole-sign houses. This is not an interpretation — readings and remedies are given only by Astrologer Rajat Thakur. Astrology offers spiritual guidance and is not a substitute for medical, legal or financial advice.";

export function chartFor(b: BirthInput): ChartResult {
  return calculateChart({ date: b.date, time: b.unsure || !b.time ? "12:00" : b.time, timeZone: b.place.timezone, latitude: b.place.latitude, longitude: b.place.longitude });
}

/** Builds the automated Janma Kundli PDF (one or two people). */
export async function buildKundliPdf(people: BirthInput[], title = "Janma Kundli") {
  const { doc, fonts: f } = await newDoc();
  doc.setTitle(`${title} — ${people.map((p) => p.name).join(" & ")}`);
  const fmt = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  for (const person of people) {
    const chart = chartFor(person);
    const page = doc.addPage([595, 842]);
    header(page, f, `${title}`, safe(`${person.name} · ${person.date} ${person.unsure ? "(time uncertain — noon used)" : person.time} · ${person.place.label}`, f.sans));
    const summary: [string, string][] = [
      ["Lagna (Ascendant)", `${SIGNS[chart.lagnaSign]} · ${SIGNS_SA[chart.lagnaSign]}`],
      ["Moon sign", SIGNS[chart.positions.find((p) => p.name === "Moon")!.sign]],
      ["Moon nakshatra", `${chart.moonNakshatra.name} · Pada ${chart.moonNakshatra.pada} (lord ${chart.moonNakshatra.lord})`],
      ["Current Mahadasha", chart.currentDasha ? `${chart.currentDasha.lord} until ${fmt(chart.currentDasha.end)}` : "—"],
      ["Ayanamsa (Lahiri)", `${chart.ayanamsa.toFixed(4)}°`],
    ];
    let y = 700;
    summary.forEach(([k, v]) => { page.drawText(k.toUpperCase(), { x: 40, y, size: 7.5, font: f.label, color: C.goldDeep }); page.drawText(safe(v, f.sans), { x: 180, y, size: 10, font: f.sans, color: C.ink }); y -= 18; });
    drawChart(page, f, chart.positions, chart.lagnaSign, "D1", 40, 380, 240);
    drawChart(page, f, chart.positions, chart.positions[0].navamsaSign, "D9", 315, 380, 240);
    const yEnd = positionsTable(page, f, chart, 40, 340);
    footer(page, f, DISCLAIMER);
    // Dasha page
    const p2 = doc.addPage([595, 842]);
    header(p2, f, "Vimshottari Mahadasha", safe(`${person.name} · from Moon in ${NAKSHATRAS[chart.moonNakshatra.index]}`, f.sans));
    let yy = 690;
    for (const d of chart.dasha) {
      const cur = chart.currentDasha?.start === d.start;
      if (cur) p2.drawRectangle({ x: 36, y: yy - 6, width: 523, height: 20, color: C.ivory });
      p2.drawText(d.lord, { x: 44, y: yy, size: 12, font: f.serif, color: C.ink });
      p2.drawText(`${fmt(d.start)} – ${fmt(d.end)}${cur ? "   (current)" : ""}`, { x: 200, y: yy, size: 10, font: f.sans, color: cur ? C.goldDeep : C.ink });
      yy -= 26;
    }
    void yEnd;
    footer(p2, f, DISCLAIMER);
  }
  return doc.save();
}

/** Creates (or refreshes) the automated chart appendix for a paid report order. Keeps any Guruji-uploaded PDF. */
export async function generateAutomatedReport(id: string) {
  const sql = db(); if (!sql) throw new Error("Database not configured");
  const [r] = await sql<{ birth: BirthInput; partner: BirthInput | null; report_code: string; pdf_name: string | null }[]>`select birth, partner, report_code, pdf_name from report_orders where id = ${id}`;
  if (!r) throw new Error("Report order not found");
  if (r.pdf_name && !r.pdf_name.startsWith("automated-")) return; // Guruji's final PDF already uploaded (it already includes the appendix)
  const bytes = await buildKundliPdf([r.birth, ...(r.partner ? [r.partner] : [])], "Automated Chart Appendix");
  await sql`update report_orders set pdf = ${Buffer.from(bytes)}, pdf_name = ${`automated-${id}.pdf`}, updated_at = now() where id = ${id}`;
}

/** Merges Guruji's uploaded reading with the automated appendix and stores it. */
export async function attachExpertPdf(id: string, upload: Uint8Array) {
  const sql = db(); if (!sql) throw new Error("Database not configured");
  const [r] = await sql<{ birth: BirthInput; partner: BirthInput | null }[]>`select birth, partner from report_orders where id = ${id}`;
  if (!r) throw new Error("Report order not found");
  const merged = await PDFDocument.load(upload);
  const appendix = await PDFDocument.load(await buildKundliPdf([r.birth, ...(r.partner ? [r.partner] : [])], "Automated Chart Appendix"));
  (await merged.copyPages(appendix, appendix.getPageIndices())).forEach((p) => merged.addPage(p));
  await sql`update report_orders set pdf = ${Buffer.from(await merged.save())}, pdf_name = ${`astro-raj-report-${id}.pdf`}, updated_at = now() where id = ${id}`;
}

/** Marks a report delivered and emails a secure download link (also shown in the customer account). */
export async function deliverReport(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const sql = db(); if (!sql) return { ok: false, error: "Database not configured" };
  const [r] = await sql<{ email: string; name: string; report_code: string; has_pdf: boolean; payment_status: string; download_token: string | null; pdf_name: string | null }[]>`
    select email, name, report_code, pdf is not null as has_pdf, payment_status, download_token, pdf_name from report_orders where id = ${id}`;
  if (!r) return { ok: false, error: "Report not found" };
  if (r.payment_status !== "paid") return { ok: false, error: "Report is not paid" };
  if (!r.has_pdf) return { ok: false, error: "Upload Guruji's PDF (or generate the automated appendix) first" };
  if (r.report_code !== "free-kundli" && r.pdf_name?.startsWith("automated-")) return { ok: false, error: "Upload Guruji's written reading before delivering an expert report" };
  const token = r.download_token ?? crypto.randomBytes(24).toString("base64url");
  await sql`update report_orders set status = 'delivered', delivered_at = now(), download_token = ${token}, updated_at = now() where id = ${id}`;
  await notify("service", { id, email: r.email, name: r.name, title: "Your Astro Raj report is ready", rows: [["Download", absoluteUrl(`/api/reports/download?token=${token}`)]],
    customerFooter: "The link is personal — please do not share it. The report is also available in your Astro Raj account." });
  return { ok: true };
}
