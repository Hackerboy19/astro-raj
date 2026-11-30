#!/usr/bin/env node
/**
 * One-time (re-runnable) importer: pulls the REAL business content and photos
 * from the currently live astroraj.org so the redesign never invents prices,
 * products, testimonials or statistics.
 *
 * Writes:
 *   data/live/*.json      – services, products, courses, pricing, packages, faqs, testimonials, pages
 *   data/live/report.json – what was found / what failed
 *   public/images/**      – every /images/... asset referenced by the live site
 *
 * Runs in GitHub Actions (.github/workflows/sync-live.yml) because it needs open internet.
 */
import fs from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import { parse } from "node-html-parser";

const ORIGIN = process.env.LIVE_ORIGIN || "https://astroraj.org";
const ROOT = process.cwd();
const OUT = path.join(ROOT, "data/live");
const report = { origin: ORIGIN, startedAt: new Date().toISOString(), counts: {}, warnings: [], failedImages: [] };

const UA = { "user-agent": "Mozilla/5.0 (AstroRaj content sync; +https://astroraj.org)" };
async function getText(url) {
  const r = await fetch(url.startsWith("http") ? url : ORIGIN + url, { headers: UA });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.text();
}

/* ---------- RSC payload helpers ---------- */
function rscText(html) {
  const out = [];
  const re = /self\.__next_f\.push\(\[1,"((?:[^"\\]|\\.)*)"\]\)/g;
  let m;
  while ((m = re.exec(html))) {
    try { out.push(JSON.parse('"' + m[1] + '"')); } catch { /* skip */ }
  }
  return out.join("");
}
/**
 * Long strings in the RSC stream are emitted as text rows  `<id>:T<hexByteLength>,<text>`  and referenced as "$<id>".
 * Build an id → text map so those references can be resolved.
 */
function rscTextRows(rsc) {
  const rows = new Map();
  const re = /([0-9a-f]{1,6}):T([0-9a-f]+),/g;
  let m, lastEnd = -1;
  while ((m = re.exec(rsc))) {
    const prev = rsc[m.index - 1];
    // a row starts at the beginning, after a newline / closing bracket, or exactly where the previous text row ended
    if (!(m.index === 0 || prev === "\n" || prev === "]" || prev === "}" || m.index === lastEnd)) continue;
    const len = parseInt(m[2], 16);
    const start = m.index + m[0].length;
    const text = Buffer.from(rsc.slice(start, start + len + 16), "utf8").subarray(0, len).toString("utf8");
    rows.set(m[1], text);
    lastEnd = start + text.length;
    re.lastIndex = lastEnd; // never match inside the text body
  }
  return rows;
}
function resolveRefs(value, rows) {
  if (typeof value === "string") {
    const r = /^\$([0-9a-f]+)$/.exec(value);
    return r && rows.has(r[1]) ? rows.get(r[1]) : value;
  }
  if (Array.isArray(value)) return value.map((v) => resolveRefs(v, rows));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, resolveRefs(v, rows)]));
  return value;
}
const unresolved = (o) => JSON.stringify(o).match(/"\$[0-9a-f]+"/g)?.length ?? 0;

function balanced(t, idx) {
  let d = 0, s = null, esc = false, j = idx;
  for (; j < t.length; j++) {
    const c = t[j];
    if (s) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === s) s = null; continue; }
    if (c === '"' || c === "'" || c === "`") s = c;
    else if (c === "{" || c === "[") d++;
    else if (c === "}" || c === "]") { d--; if (d === 0) break; }
  }
  return t.slice(idx, j + 1);
}
function jsonObjects(txt) {
  const res = [];
  let idx = 0;
  while ((idx = txt.indexOf('{"id":"', idx)) !== -1) {
    const lit = balanced(txt, idx);
    try { res.push(JSON.parse(lit)); } catch { /* not json */ }
    idx += lit.length > 7 ? lit.length : 7;
  }
  return res;
}
const byKey = (arr, k) => Object.values(Object.fromEntries(arr.map((o) => [o[k], o])));

/* ---------- JS bundle helpers (Turbopack) ---------- */
function runTurbopackChunk(code, exportsSink) {
  if (!code.startsWith("(globalThis.TURBOPACK")) return;
  const cap = [];
  const body = code.replace("(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(", "__cap.push(");
  const ctx = vm.createContext({ __cap: cap, document: undefined });
  try { vm.runInContext(body, ctx, { timeout: 5000 }); } catch { return; }
  const mk = () => { const f = function () { return p; }; const p = new Proxy(f, { get: (_t, k) => (k === Symbol.toPrimitive ? () => "" : p), apply: () => p, construct: () => p }); return p; };
  for (const arr of cap) {
    for (let k = 1; k < arr.length; k += 2) {
      const fn = arr[k + 1];
      if (typeof fn !== "function") continue;
      const noop = () => {};
      const e = new Proxy({ i: mk, r: mk, A: mk, g: {}, m: {}, s: (list) => {
        for (let q = 0; q < list.length; q += 3) {
          const name = list[q], val = list[q + 2];
          if (typeof val === "function") continue;
          try { const js = JSON.stringify(val); if (js && js.length > 200) exportsSink[name] = JSON.parse(js); } catch { /* skip */ }
        }
      } }, { get: (t, k) => (k in t ? t[k] : noop) });
      try { fn(e); } catch { /* module needs real runtime; ignore */ }
    }
  }
}
function sloppyEval(lit, ns) {
  const scope = new Proxy({}, { has: (_t, k) => !(k in globalThis), get: () => ns });
  // eslint-disable-next-line no-new-func
  return new Function("__s", "with(__s){return " + lit + "}")(scope);
}

/* ---------- page text (for About / legal / landing copy) ---------- */
function pageText(html) {
  const root = parse(html);
  const main = root.querySelector("main") || root;
  const lines = [];
  for (const el of main.querySelectorAll("h1,h2,h3,h4,p,li")) {
    const tag = el.tagName.toLowerCase();
    if (tag !== "li" && el.closest("li")) continue;
    const t = el.text.replace(/\s+/g, " ").trim();
    if (!t) continue;
    lines.push((tag[0] === "h" ? "#".repeat(+tag[1]) + " " : tag === "li" ? "- " : "") + t);
  }
  return {
    title: root.querySelector("title")?.text?.trim() || "",
    description: root.querySelector('meta[name="description"]')?.getAttribute("content") || "",
    text: lines.join("\n"),
  };
}

/* ---------- testimonials (rendered server-side on the homepage) ---------- */
function extractTestimonials(rsc) {
  const out = [];
  const marker = '"title":"Verified Consultation"';
  let idx = 0;
  while ((idx = rsc.indexOf(marker, idx)) !== -1) {
    const before = rsc.slice(Math.max(0, idx - 4000), idx);
    const after = rsc.slice(idx, idx + 3000);
    const quotes = [...before.matchAll(/\["“","((?:[^"\\]|\\.)*)","”"\]/g)];
    const names = [...before.matchAll(/"children":"((?:[^"\\]|\\.)*)"\}\]/g)];
    const date = after.match(/"children":"((?:January|February|March|April|May|June|July|August|September|October|November|December) \d{4})"/);
    // the "location • service" line may be one string or an array of fragments
    const texts = [...after.slice(marker.length, 1800).matchAll(/"((?:[^"\\]|\\.){2,160})"/g)]
      .map((m) => m[1])
      .filter((s) => !/^(\$|children|className|title|ref|icon|span|div|p|null)$/.test(s) && !/[{}]|^\$|\b(?:text|flex|w-|h-|font|border|items|gap)-?/.test(s) && !/Verified Consultation/.test(s));
    let metaLine = texts.find((s) => s.includes("•") && s.replace(/[•\s]/g, "").length > 3) || "";
    if (!metaLine) { const i2 = texts.findIndex((s) => s.trim() === "•"); if (i2 > 0) metaLine = texts[i2 - 1] + " • " + (texts[i2 + 1] || ""); }
    const q = quotes.at(-1)?.[1];
    const n = names.at(-1)?.[1];
    if (q && n) {
      const [location, service] = metaLine.split("•").map((s) => { try { return JSON.parse('"' + s.trim() + '"'); } catch { return s.trim(); } });
      out.push({ quote: JSON.parse('"' + q + '"'), name: JSON.parse('"' + n + '"'), location: location || "", service: service || "", date: date?.[1] || "", verified: true });
    }
    idx += marker.length;
  }
  return byKey(out, "name");
}

async function main() {
  await fs.mkdir(OUT, { recursive: true });

  const pagesToRead = ["/", "/about", "/services", "/kundli", "/courses", "/shop", "/contact", "/book-consultation",
    "/services/astrology-consultation", "/services/vastu-consultation", "/services/online-puja", "/services/mantra-diksha",
    "/services/ayurveda", "/services/gemstones", "/privacy-policy", "/terms-and-conditions", "/refund-policy", "/disclaimer",
    "/checkout", "/cart"];
  const html = {};
  for (const p of pagesToRead) {
    try { html[p] = await getText(p); } catch (e) { report.warnings.push("page " + e.message); }
  }

  // sitemap (to preserve every indexed URL)
  const sitemapXml = await getText("/sitemap.xml");
  const sitemap = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(ORIGIN, "") || "/");
  await fs.writeFile(path.join(OUT, "sitemap-urls.json"), JSON.stringify(sitemap, null, 2));
  try { await fs.writeFile(path.join(OUT, "robots.txt"), await getText("/robots.txt")); } catch { /* optional */ }

  // products, courses, faqs from RSC payloads
  const shopRsc = rscText(html["/shop"] || "");
  const shopObjs = resolveRefs(jsonObjects(shopRsc), rscTextRows(shopRsc));
  let products = byKey(shopObjs.filter((o) => o.slug && o.price !== undefined), "slug");
  const coursesRsc = rscText(html["/courses"] || "");
  const courses = byKey(resolveRefs(jsonObjects(coursesRsc), rscTextRows(coursesRsc)).filter((o) => o.slug && o.curriculum), "slug");
  const homeRsc = rscText(html["/"] || "");
  const faqs = byKey(jsonObjects(homeRsc).filter((o) => o.question && o.answer), "id");
  const testimonials = extractTestimonials(homeRsc);

  // any sitemap product missing from /shop payload -> read its own page
  const shopSlugs = new Set(products.map((p) => p.slug));
  for (const u of sitemap.filter((u) => u.startsWith("/shop/"))) {
    const slug = u.split("/")[2];
    if (shopSlugs.has(slug)) continue;
    try {
      const pr = rscText(await getText(u));
      const found = resolveRefs(jsonObjects(pr), rscTextRows(pr)).find((o) => o.slug === slug && o.price !== undefined);
      if (found) products.push(found); else report.warnings.push("product not found " + slug);
    } catch (e) { report.warnings.push("product page " + e.message); }
  }

  // Any reference still unresolved (string emitted on another page) → read the item's own page.
  for (const [list, base] of [[products, "/shop/"], [courses, "/courses/"]]) {
    for (let i = 0; i < list.length; i++) {
      if (!unresolved(list[i])) continue;
      try {
        const pr = rscText(await getText(base + list[i].slug));
        const own = resolveRefs(jsonObjects(pr), rscTextRows(pr)).find((o) => o.slug === list[i].slug);
        if (own && unresolved(own) < unresolved(list[i])) list[i] = own;
      } catch (e) { report.warnings.push("detail page " + e.message); }
    }
  }
  report.unresolvedReferences = [...products, ...courses].reduce((a, o) => a + unresolved(o), 0);

  // JS bundles -> pricing matrix, nav, settings, services, categories, packages
  const chunkUrls = new Set();
  for (const h of Object.values(html)) for (const m of h.matchAll(/\/_next\/static\/chunks\/[^"'\s\\]+\.js/g)) chunkUrls.add(m[0]);
  for (const extra of ["/services/baglamukhi-brahmastra-pooja", "/courses/advanced-vastu-course", "/shop/columbia-emerald", "/admin"]) {
    try { const h = await getText(extra); for (const m of h.matchAll(/\/_next\/static\/chunks\/[^"'\s\\]+\.js/g)) chunkUrls.add(m[0]); } catch { /* optional */ }
  }
  const chunks = {};
  for (const u of chunkUrls) { try { chunks[u] = await getText(u); } catch (e) { report.warnings.push("chunk " + e.message); } }
  const ns = {};
  for (const code of Object.values(chunks)) runTurbopackChunk(code, ns);

  const services = [], categories = [], packages = [];
  const seen = new Set();
  for (const t of Object.values(chunks)) {
    let i = 0;
    while ((i = t.indexOf('categoryId:"', i)) !== -1) {
      const st = t.lastIndexOf('{id:"', i); i++;
      if (st < 0) continue;
      try { const o = sloppyEval(balanced(t, st), ns); if (o?.slug && !seen.has(o.id)) { seen.add(o.id); services.push(JSON.parse(JSON.stringify(o))); } } catch (e) { report.warnings.push("service eval " + e.message); }
    }
    i = 0;
    while ((i = t.indexOf("normalPrice:", i)) !== -1) {
      const st = t.lastIndexOf('{id:"', i); i++;
      try { const o = sloppyEval(balanced(t, st), ns); if (o?.id && !packages.find((p) => p.id === o.id)) packages.push(JSON.parse(JSON.stringify(o))); } catch { /* skip */ }
    }
    for (const id of ["astrology", "vastu", "puja", "mantra-diksha", "ayurveda", "gemstones"]) {
      if (categories.find((c) => c.id === id)) continue;
      let k = -1;
      while ((k = t.indexOf('{id:"' + id + '"', k + 1)) !== -1) {
        try { const o = sloppyEval(balanced(t, k), ns); if (o && !o.categoryId && o.label) { categories.push({ id: o.id, label: o.label }); break; } } catch { /* skip */ }
      }
    }
  }

  const pages = {};
  for (const [p, h] of Object.entries(html)) pages[p] = pageText(h);

  const files = {
    "settings.json": ns.SITE_SETTINGS || null,
    "nav.json": ns.NAV_LINKS || null,
    "consultation-pricing.json": ns.CONSULTATION_PRICING_MATRIX || null,
    "consultation-packages.json": packages,
    "service-categories.json": categories,
    "services.json": services,
    "products.json": products,
    "courses.json": courses,
    "faqs.json": faqs,
    "testimonials.json": testimonials,
    "pages.json": pages,
    "other-exports.json": Object.fromEntries(Object.entries(ns).filter(([k]) => !["SITE_SETTINGS", "NAV_LINKS", "CONSULTATION_PRICING_MATRIX"].includes(k))),
  };
  // Safety guard: never overwrite good data with an empty/partial import (e.g. after the domain points at the new site).
  const minimums = { "products.json": 50, "services.json": 10, "courses.json": 3, "consultation-pricing.json": 4 };
  for (const [f, min] of Object.entries(minimums)) {
    const n = Array.isArray(files[f]) ? files[f].length : 0;
    if (n < min && process.env.FORCE_SYNC !== "1") throw new Error(`Refusing to write: ${f} has ${n} records (< ${min}). Is LIVE_ORIGIN still the old site? Set FORCE_SYNC=1 to override.`);
  }
  for (const [f, v] of Object.entries(files)) {
    await fs.writeFile(path.join(OUT, f), JSON.stringify(v, null, 2));
    report.counts[f] = Array.isArray(v) ? v.length : v ? Object.keys(v).length : 0;
  }

  // images: everything under /images referenced anywhere + icons
  const imageSet = new Set();
  const scan = (s) => { for (const m of s.matchAll(/\/images\/[A-Za-z0-9_\-./%()]+?\.(?:jpe?g|png|webp|avif|gif|svg)/gi)) imageSet.add(decodeURIComponent(m[0])); };
  scan(JSON.stringify(files));
  for (const h of Object.values(html)) scan(h.replace(/%2F/gi, "/"));
  for (const c of Object.values(chunks)) scan(c);
  const iconLinks = new Set();
  for (const h of Object.values(html)) for (const m of h.matchAll(/<link[^>]+rel="(?:icon|apple-touch-icon|shortcut icon)"[^>]+href="([^"?]+)/g)) iconLinks.add(m[1]);
  for (const m of (html["/"] || "").matchAll(/property="og:image" content="([^"]+)"/g)) iconLinks.add(new URL(m[1], ORIGIN).pathname);
  const all = [...imageSet, ...iconLinks].filter((p) => p.startsWith("/") && !p.startsWith("/_next"));
  let ok = 0;
  const queue = [...all];
  async function worker() {
    while (queue.length) {
      const rel = queue.shift();
      const dest = path.join(ROOT, "public", rel);
      try {
        await fs.access(dest); ok++; continue;
      } catch { /* download */ }
      try {
        const r = await fetch(ORIGIN + encodeURI(rel), { headers: UA });
        if (!r.ok) throw new Error(String(r.status));
        const buf = Buffer.from(await r.arrayBuffer());
        await fs.mkdir(path.dirname(dest), { recursive: true });
        await fs.writeFile(dest, buf); ok++;
      } catch (e) { report.failedImages.push(rel + " " + e.message); }
    }
  }
  await Promise.all(Array.from({ length: 8 }, worker));
  report.counts.images = ok;
  report.counts.imagesReferenced = all.length;
  report.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(OUT, "report.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report.counts, null, 2));
  if (report.warnings.length) console.log("warnings:", report.warnings.slice(0, 30));
  if (report.failedImages.length) console.log("failed images:", report.failedImages.length);
}

main().catch(async (e) => {
  report.fatal = String(e?.stack || e);
  await fs.mkdir(OUT, { recursive: true });
  await fs.writeFile(path.join(OUT, "report.json"), JSON.stringify(report, null, 2));
  console.error(e);
  process.exit(1);
});
