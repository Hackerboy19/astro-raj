import "server-only";
import fs from "node:fs";
import path from "node:path";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { GRAHA_ABBR, NAKSHATRAS, SIGNS, fmtDeg, type ChartResult, type Position } from "@/lib/kundli/engine";

export const C = { navy: rgb(0.043, 0.063, 0.149), gold: rgb(0.847, 0.725, 0.471), goldDeep: rgb(0.66, 0.53, 0.29), ink: rgb(0.11, 0.094, 0.19), muted: rgb(0.42, 0.4, 0.5), ivory: rgb(0.965, 0.94, 0.898), line: rgb(0.85, 0.8, 0.7) };
const font = (f: string) => fs.readFileSync(path.join(process.cwd(), "assets/pdf-fonts", f));

export async function newDoc() {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setProducer("Astro Raj"); doc.setCreator("astroraj.org");
  const fonts = {
    serif: await doc.embedFont(font("Cormorant-Medium.ttf"), { subset: true }),
    sans: await doc.embedFont(font("Manrope-Regular.ttf"), { subset: true }),
    label: await doc.embedFont(font("Cinzel-SemiBold.ttf"), { subset: true }),
  };
  return { doc, fonts };
}

/** Removes glyphs the embedded Latin fonts cannot draw (keeps PDFs from failing on non-Latin input). */
export const safe = (s: string, f: PDFFont) => [...s].map((ch) => { try { f.encodeText(ch); return ch; } catch { return "?"; } }).join("");

export function header(page: PDFPage, f: Awaited<ReturnType<typeof newDoc>>["fonts"], title: string, sub: string) {
  const { width, height } = page.getSize();
  page.drawRectangle({ x: 0, y: height - 110, width, height: 110, color: C.navy });
  page.drawText("ASTRO RAJ · RISHIKESH", { x: 40, y: height - 42, size: 9, font: f.label, color: C.gold });
  page.drawText(safe(title, f.serif), { x: 40, y: height - 76, size: 24, font: f.serif, color: C.ivory });
  page.drawText(safe(sub, f.sans), { x: 40, y: height - 96, size: 9, font: f.sans, color: C.gold });
}

export function footer(page: PDFPage, f: Awaited<ReturnType<typeof newDoc>>["fonts"], text: string) {
  page.drawLine({ start: { x: 40, y: 46 }, end: { x: page.getWidth() - 40, y: 46 }, thickness: 0.5, color: C.line });
  page.drawText(safe(text, f.sans), { x: 40, y: 32, size: 7.5, font: f.sans, color: C.muted, maxWidth: page.getWidth() - 80 });
}

/** North-Indian chart drawn with vector lines (house 1 at top, counter-clockwise). */
export function drawChart(page: PDFPage, f: Awaited<ReturnType<typeof newDoc>>["fonts"], positions: Position[], ascSign: number, mode: "D1" | "D9", x: number, y: number, size: number) {
  const s = size / 400;
  const P = (px: number, py: number) => ({ x: x + px * s, y: y + (400 - py) * s });
  const L = (a: [number, number], b: [number, number]) => page.drawLine({ start: P(...a), end: P(...b), thickness: 1, color: C.goldDeep });
  page.drawRectangle({ x, y, width: size, height: size, borderColor: C.goldDeep, borderWidth: 1.2, color: rgb(0.99, 0.975, 0.95) });
  L([0, 0], [400, 400]); L([400, 0], [0, 400]); L([200, 0], [400, 200]); L([400, 200], [200, 400]); L([200, 400], [0, 200]); L([0, 200], [200, 0]);
  const H: { c: [number, number]; s: [number, number] }[] = [
    { c: [200, 105], s: [200, 182] }, { c: [100, 48], s: [100, 88] }, { c: [48, 100], s: [88, 100] }, { c: [105, 200], s: [182, 200] },
    { c: [48, 300], s: [88, 300] }, { c: [100, 352], s: [100, 312] }, { c: [200, 295], s: [200, 218] }, { c: [300, 352], s: [300, 312] },
    { c: [352, 300], s: [312, 300] }, { c: [295, 200], s: [218, 200] }, { c: [352, 100], s: [312, 100] }, { c: [300, 48], s: [300, 88] },
  ];
  const by: Record<number, Position[]> = {};
  positions.forEach((p) => { const sg = mode === "D9" ? p.navamsaSign : p.sign; (by[(sg - ascSign + 12) % 12] ??= []).push(p); });
  H.forEach((h, i) => {
    const sp = P(...h.s);
    page.drawText(String(((ascSign + i) % 12) + 1), { x: sp.x - 3, y: sp.y - 3, size: 8, font: f.sans, color: C.muted });
    (by[i] ?? []).forEach((p, j, arr) => {
      const t = GRAHA_ABBR[p.name] + (p.retrograde && p.name !== "Rahu" && p.name !== "Ketu" ? "(R)" : "");
      const w = f.sans.widthOfTextAtSize(t, 9);
      const cp = P(h.c[0], h.c[1] + (j - (arr.length - 1) / 2) * 15);
      page.drawText(t, { x: cp.x - w / 2, y: cp.y - 3, size: 9, font: f.sans, color: p.name === "Lagna" ? C.goldDeep : C.ink });
    });
  });
  page.drawText(mode === "D1" ? "Rashi (D1)" : "Navamsa (D9)", { x, y: y - 14, size: 9, font: f.label, color: C.goldDeep });
}

export function positionsTable(page: PDFPage, f: Awaited<ReturnType<typeof newDoc>>["fonts"], chart: ChartResult, x: number, yTop: number) {
  const cols = [["Graha", 0], ["Sign", 70], ["Degree", 160], ["Nakshatra", 220], ["Pada", 340], ["House", 380], ["D9", 425]] as const;
  cols.forEach(([h, dx]) => page.drawText(h.toUpperCase(), { x: x + dx, y: yTop, size: 7.5, font: f.label, color: C.goldDeep }));
  let y = yTop - 16;
  for (const p of chart.positions) {
    const cells = [p.name + (p.retrograde && p.name !== "Rahu" && p.name !== "Ketu" ? " (R)" : ""), SIGNS[p.sign], fmtDeg(p.degreeInSign), NAKSHATRAS[p.nakshatra], String(p.pada), String(p.house), SIGNS[p.navamsaSign]];
    cells.forEach((c, i) => page.drawText(c, { x: x + cols[i][1], y, size: 9, font: f.sans, color: C.ink }));
    page.drawLine({ start: { x, y: y - 5 }, end: { x: x + 490, y: y - 5 }, thickness: 0.3, color: C.line });
    y -= 17;
  }
  return y;
}
