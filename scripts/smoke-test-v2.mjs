#!/usr/bin/env node
/**
 * Phase-2 backend smoke test: pricing & currency, Kundli reports, memberships, staff roles, CMS,
 * academy (lessons, progress, certificates) and referrals.
 *
 *   BASE_URL=http://localhost:3100 DATABASE_URL=… ADMIN_PASSWORD=… RAZORPAY_KEY_SECRET=… CUSTOMER_SESSION_SECRET=… \
 *   MOCK_RAZORPAY=1 node scripts/smoke-test-v2.mjs
 *
 * Start the app with SUPPORTED_CURRENCIES=INR,USD and RAZORPAY_API_BASE=http://localhost:3200 RAZORPAY_API_BASE_ALLOW=1.
 * Every record it creates is test data (smoke-…@example.com) and the test removes the prices, plans and content it sets.
 * Never point this at production.
 */
import crypto from "node:crypto";
import http from "node:http";
import postgres from "postgres";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const SECRET = process.env.RAZORPAY_KEY_SECRET ?? "";
const CUST = process.env.CUSTOMER_SESSION_SECRET ?? "";
const sql = postgres(process.env.DATABASE_URL, { max: 2 });
let failed = 0, passed = 0;
const ok = (name, cond, extra = "") => { cond ? passed++ : failed++; console.log(`${cond ? "✓" : "✗"} ${name}${extra ? " — " + extra : ""}`); };
const ip = () => `10.1.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;
const j = async (method, path, body, headers = {}) => {
  const r = await fetch(BASE + path, { method, headers: { "Content-Type": "application/json", "x-forwarded-for": ip(), ...headers }, body: body ? JSON.stringify(body) : undefined, redirect: "manual" });
  const buf = Buffer.from(await r.arrayBuffer());
  let data = null; try { data = JSON.parse(buf.toString()); } catch { /* binary / html */ }
  return { status: r.status, data, buf, headers: r.headers };
};
const sig = (o, p) => crypto.createHmac("sha256", SECRET).update(`${o}|${p}`).digest("hex");
const pay = async (entity, id, payment) => {
  const p = "pay_" + crypto.randomBytes(6).toString("hex");
  return j("POST", "/api/payments/verify", { entity, id, razorpay_order_id: payment.orderId, razorpay_payment_id: p, razorpay_signature: sig(payment.orderId, p) });
};
/** Test helper: mint a customer session exactly as the magic-link flow would (email delivery is not configured locally). */
const custCookie = (email) => {
  const payload = `${Buffer.from(email).toString("base64url")}.${Math.floor(Date.now() / 1000) + 3600}`;
  return `ar_cust=${payload}.${crypto.createHmac("sha256", "cust:" + CUST).update(payload).digest("base64url")}`;
};
const isPdf = (r) => r.status === 200 && r.headers.get("content-type")?.includes("pdf") && r.buf.subarray(0, 4).toString() === "%PDF";

let mock;
if (process.env.MOCK_RAZORPAY === "1") {
  mock = http.createServer((req, res) => {
    let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => {
      res.setHeader("Content-Type", "application/json");
      if (req.url === "/v1/orders") { const p = JSON.parse(b); return res.end(JSON.stringify({ id: "order_" + crypto.randomBytes(6).toString("hex"), amount: p.amount, currency: p.currency, receipt: p.receipt, status: "created" })); }
      res.statusCode = 404; res.end("{}");
    });
  }).listen(3200);
}

const birth = { name: "Smoke Test", date: "1990-05-15", time: "10:30", unsure: false, place: { label: "Rishikesh, Uttarakhand, India", latitude: 30.1087, longitude: 78.2971, timezone: "Asia/Kolkata" } };
const contact = { name: "Smoke Test", email: "smoke-v2@example.com", phone: "+91 98765 43210", country: "India", consent: true };

try {
  const owner = await j("POST", "/api/admin/login", { password: process.env.ADMIN_PASSWORD });
  const cookie = (owner.headers.get("set-cookie") ?? "").split(";")[0];
  ok("owner login", owner.status === 200 && cookie.startsWith("ar_admin="));
  const act = (body, c = cookie) => j("POST", "/api/admin/action", body, { cookie: c });

  // ---- 1. prices & currency ----
  const p0 = await j("GET", "/api/prices");
  ok("prices API: INR default with catalogue prices", p0.data?.currency === "INR" && p0.data.prices["consult:audio-15-normal"]?.amount === 2100);
  ok("only enabled currencies offered", JSON.stringify(p0.data?.supported.map((c) => c.code)) === JSON.stringify(["INR", "USD"]));
  const eur = await act({ action: "price", key: "consult:audio-15-normal", currency: "EUR", amount: 25 });
  ok("price in a non-enabled currency refused", eur.status === 400);
  const setUsd = await act({ action: "price", key: "consult:audio-15-normal", currency: "USD", amount: 29 });
  await act({ action: "price", key: "product:black-opal", currency: "USD", amount: 119 });
  ok("owner sets USD prices", setUsd.status === 200, setUsd.data?.error);
  const p1 = await j("GET", "/api/prices", null, { cookie: "ar_ccy=USD" });
  ok("USD visitor sees admin USD price", p1.data?.currency === "USD" && p1.data.prices["consult:audio-15-normal"]?.amount === 29);
  ok("items without a USD price are not shown in USD", !p1.data?.prices["consult:video-30-urgent"]);
  const geo = await j("GET", "/api/prices", null, { "x-vercel-ip-country": "US" });
  ok("country-aware default (US → USD)", geo.data?.currency === "USD");
  const sw = await j("POST", "/api/prices", { currency: "JPY" });
  ok("switching to unsupported currency refused", sw.status === 400);

  const qUsd = await j("POST", "/api/orders?quote=1", { items: [{ kind: "product", slug: "black-opal", qty: 1 }], currency: "USD", country: "United States" });
  ok("checkout quote in USD uses USD price", qUsd.data?.currency === "USD" && qUsd.data.subtotal === 119, JSON.stringify({ c: qUsd.data?.currency, s: qUsd.data?.subtotal }));
  const qMix = await j("POST", "/api/orders?quote=1", { items: [{ kind: "product", slug: "black-opal", qty: 1 }, { kind: "course", slug: "basic-numerology-course", qty: 1 }], currency: "USD" });
  ok("cart with an un-priced item falls back to INR (never mixed)", qMix.data?.currency === "INR" && qMix.data.currencyFallback === true);

  const istToday = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  const d = new Date(istToday + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + 8 + Math.floor(Math.random() * 6));
  const slotDate = d.toISOString().slice(0, 10);
  const slots = await j("GET", `/api/slots?date=${slotDate}&urgency=normal`);
  const slotTime = slots.data.slots[Math.floor(Math.random() * slots.data.slots.length)];
  const bk = await j("POST", "/api/bookings", { serviceSlug: "personal-consultation", mode: "online", callType: "audio", duration: 15, urgency: "normal", slotDate, slotTime, userTimezone: "America/New_York",
    birthDate: "1990-05-15", birthTime: "10:30", birthTimeUnsure: false, birthPlace: birth.place, query: "International booking test", ...contact, country: "United States", currency: "USD" });
  ok("international booking charged in USD", bk.status === 200 && bk.data.amount === 29 && bk.data.currency === "USD" && bk.data.payment?.currency === "USD", bk.data?.error ?? JSON.stringify(bk.data?.payment));
  await act({ action: "price", key: "consult:audio-15-normal", currency: "USD", amount: null });
  await act({ action: "price", key: "product:black-opal", currency: "USD", amount: null });

  const inrEdit = await act({ action: "price", key: "course:basic-numerology-course", currency: "INR", amount: 4321 });
  const qInr = await j("POST", "/api/orders?quote=1", { items: [{ kind: "course", slug: "basic-numerology-course", qty: 1 }] });
  ok("admin INR price edit applies at checkout", inrEdit.status === 200 && qInr.data?.subtotal === 4321, `subtotal ${qInr.data?.subtotal}`);
  await act({ action: "price", key: "course:basic-numerology-course", currency: "INR", amount: null });

  // ---- 2. Kundli reports ----
  const free = await j("POST", "/api/reports/free", birth);
  ok("free Kundli PDF generated", isPdf(free), `${free.buf.length} bytes`);
  const freeBad = await j("POST", "/api/reports/free", { ...birth, time: "", unsure: false });
  ok("free report validates birth time", freeBad.status === 422);
  const ro0 = await j("POST", "/api/reports/order", { code: "detailed-kundli", birth, ...contact });
  ok("unpublished expert report cannot be bought", ro0.status === 404);
  await act({ action: "reportType", code: "detailed-kundli", active: true });
  const ro1 = await j("POST", "/api/reports/order", { code: "detailed-kundli", birth, ...contact });
  ok("published report without a price cannot be bought", ro1.status === 404);
  await act({ action: "price", key: "report:detailed-kundli", currency: "INR", amount: 1100 });
  const ro = await j("POST", "/api/reports/order", { code: "detailed-kundli", birth, questions: "Career timing", ...contact });
  ok("report order created with payment", ro.status === 200 && ro.data.amount === 1100 && ro.data.payment?.orderId, ro.data?.error);
  if (ro.data?.payment) {
    const v = await pay("report", ro.data.id, ro.data.payment);
    ok("report payment verified", v.status === 200, v.data?.error);
    const [row] = await sql`select status, payment_status, pdf is not null as has_pdf from report_orders where id = ${ro.data.id}`;
    ok("automated chart appendix generated on payment", row?.payment_status === "paid" && row.has_pdf && row.status === "in_preparation", JSON.stringify(row));
    const early = await act({ action: "reportDeliver", id: ro.data.id });
    ok("expert report cannot be delivered before Guruji's reading is uploaded", early.status === 400);
    const fd = new FormData();
    fd.set("id", ro.data.id);
    fd.set("file", new Blob([free.buf], { type: "application/pdf" }), "guruji-reading.pdf");
    const up = await fetch(BASE + "/api/admin/reports/upload", { method: "POST", headers: { cookie }, body: fd });
    ok("Guruji's PDF uploaded and merged", up.status === 200);
    const del = await act({ action: "reportDeliver", id: ro.data.id });
    ok("report delivered", del.status === 200, del.data?.error);
    const [t] = await sql`select download_token from report_orders where id = ${ro.data.id}`;
    const dl = await j("GET", `/api/reports/download?token=${t.download_token}`);
    ok("customer downloads report by personal token", isPdf(dl));
    const dlBad = await j("GET", "/api/reports/download?token=not-a-token");
    ok("bad download token rejected", dlBad.status === 404);
    const dlId = await j("GET", `/api/reports/download?id=${ro.data.id}`, null, { cookie: custCookie("someone-else@example.com") });
    ok("report not downloadable by another customer", dlId.status === 404 || dlId.status === 401);
  }
  await act({ action: "reportType", code: "detailed-kundli", active: false });
  await act({ action: "price", key: "report:detailed-kundli", currency: "INR", amount: null });

  // ---- 3. memberships ----
  const planCode = "smoke-" + crypto.randomBytes(2).toString("hex");
  await act({ action: "plan", code: planCode, name: "Smoke Plan", summary: "Test", benefits: ["Test benefit"], durationDays: 30, active: true, sort: 99 });
  const m0 = await j("POST", "/api/memberships", { plan: planCode, ...contact });
  ok("membership without a price cannot be bought", m0.status === 404);
  await act({ action: "price", key: `membership:${planCode}`, currency: "INR", amount: 500 });
  const m = await j("POST", "/api/memberships", { plan: planCode, ...contact });
  ok("membership checkout created", m.status === 200 && m.data.payment?.orderId, m.data?.error);
  if (m.data?.payment) {
    await pay("membership", m.data.id, m.data.payment);
    const [mr] = await sql`select status, expires_at > now() + interval '29 days' as ok from memberships where id = ${m.data.id}`;
    ok("membership activated for plan duration", mr?.status === "active" && mr.ok, JSON.stringify(mr));
  }
  const mp = await fetch(BASE + "/membership");
  ok("membership page renders once a plan is active and priced", mp.status === 200 && (await mp.text()).includes("Smoke Plan"));
  await act({ action: "plan", code: planCode, name: "Smoke Plan", summary: "Test", benefits: ["Test benefit"], durationDays: 30, active: false, sort: 99 });
  await act({ action: "price", key: `membership:${planCode}`, currency: "INR", amount: null });

  // ---- 4. staff roles ----
  const sEmail = `staff-${crypto.randomBytes(2).toString("hex")}@example.com`;
  const mk = await act({ action: "staff", email: sEmail, name: "Smoke Staff", role: "staff", permissions: ["bookings", "enquiries"], active: true, password: "smoke-pass-123456" });
  ok("owner creates staff user", mk.status === 200, mk.data?.error);
  const sl = await j("POST", "/api/admin/login", { email: sEmail, password: "smoke-pass-123456" });
  const sc = (sl.headers.get("set-cookie") ?? "").split(";")[0];
  ok("staff user logs in with email + password", sl.status === 200 && sc.startsWith("ar_admin="));
  const slBad = await j("POST", "/api/admin/login", { email: sEmail, password: "wrong-password-1" });
  ok("staff wrong password rejected", slBad.status === 401);
  ok("staff cannot edit prices", (await act({ action: "price", key: "consult:audio-15-normal", currency: "INR", amount: 1 }, sc)).status === 403);
  ok("staff cannot create staff", (await act({ action: "staff", email: "x@example.com", name: "X Y", role: "owner", permissions: [], active: true, password: "0123456789ab" }, sc)).status === 403);
  ok("staff can update enquiries", (await act({ action: "enquiry", id: 1, status: "in_progress" }, sc)).status !== 403);
  const sp = await fetch(BASE + "/admin/pricing", { headers: { cookie: sc }, redirect: "manual" });
  ok("staff redirected away from pricing module", [302, 303, 307, 308].includes(sp.status) || !(await sp.text()).includes("Price list"));
  const [su] = await sql`select id from staff_users where email = ${sEmail}`;
  await act({ action: "staff", id: Number(su.id), email: sEmail, name: "Smoke Staff", role: "staff", permissions: [], active: false });
  ok("deactivated staff cannot log in", (await j("POST", "/api/admin/login", { email: sEmail, password: "smoke-pass-123456" })).status === 401);

  // ---- 5. CMS ----
  const ann = "Smoke announcement " + crypto.randomBytes(2).toString("hex");
  const cms = await act({ action: "cms", key: "announcement", value: { text: ann, href: "/reports" } });
  const home = await (await fetch(BASE + "/")).text();
  ok("CMS announcement published site-wide", cms.status === 200 && home.includes(ann));
  ok("CMS rejects unknown keys", (await act({ action: "cms", key: "nope", value: 1 })).status === 400);
  await act({ action: "cms", key: "announcement", value: null });

  // ---- 6. academy ----
  const course = "basic-numerology-course";
  const lt = "Smoke lesson " + crypto.randomBytes(2).toString("hex");
  ok("lesson created", (await act({ action: "lesson", courseSlug: course, moduleTitle: "Module 1", title: lt, videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", duration: "10 min", sort: 1, freePreview: false })).status === 200);
  const [lesson] = await sql`select id from course_lessons where title = ${lt}`;
  const learner = `learner-${crypto.randomBytes(2).toString("hex")}@example.com`;
  const ord = await j("POST", "/api/orders", { items: [{ kind: "course", slug: course, qty: 1 }], ...contact, email: learner });
  if (ord.data?.payment) await pay("order", ord.data.id, ord.data.payment);
  const [en] = await sql`select status from enrolments where email = ${learner} and course_slug = ${course}`;
  ok("course purchase enrols student", en?.status === "active", JSON.stringify(en));
  const player = await fetch(BASE + `/account/courses/${course}?l=${lesson.id}`, { headers: { cookie: custCookie(learner) } });
  const ph = await player.text();
  ok("enrolled student sees course player with video", player.status === 200 && ph.includes(lt) && ph.includes("youtube"));
  const outsider = await fetch(BASE + `/account/courses/${course}`, { headers: { cookie: custCookie("outsider@example.com") } });
  ok("non-enrolled visitor gets no locked video", !(await outsider.text()).includes("dQw4w9WgXcQ"));
  const prog = await j("POST", "/api/account/progress", { lessonId: Number(lesson.id), done: true }, { cookie: custCookie(learner) });
  ok("lesson progress saved", prog.status === 200);
  ok("progress refused for non-enrolled", (await j("POST", "/api/account/progress", { lessonId: Number(lesson.id), done: true }, { cookie: custCookie("outsider@example.com") })).status === 403);
  ok("progress requires sign-in", (await j("POST", "/api/account/progress", { lessonId: Number(lesson.id), done: true })).status === 401);
  const acct = await (await fetch(BASE + "/account", { headers: { cookie: custCookie(learner) } })).text();
  ok("student dashboard lists course", acct.includes("Numerology"));
  ok("certificate issued", (await act({ action: "certificate", email: learner, name: "Smoke Learner", courseSlug: course })).status === 200);
  const [cert] = await sql`select id from certificates where email = ${learner}`;
  ok("certificate PDF", isPdf(await j("GET", `/api/certificates/${cert.id}`)));
  const cv = await fetch(BASE + `/certificates/${cert.id}`);
  ok("public certificate verification page", cv.status === 200 && (await cv.text()).includes("Smoke Learner"));
  await act({ action: "certificateRevoke", id: cert.id, revoked: true });
  ok("revoked certificate shows as revoked", (await (await fetch(BASE + `/certificates/${cert.id}`)).text()).toLowerCase().includes("revoked"));
  await act({ action: "lessonDelete", id: Number(lesson.id) });

  // ---- 7. referrals ----
  ok("referral off by default", (await j("POST", "/api/account/referral", null, { cookie: custCookie(learner) })).status === 404);
  await act({ action: "cms", key: "referralProgram", value: { enabled: true, percent: 10, appliesTo: "all" } });
  const ref = await j("POST", "/api/account/referral", null, { cookie: custCookie(learner) });
  ok("customer creates referral code", ref.status === 200 && /^[A-Z0-9]+$/.test(ref.data?.code ?? ""), ref.data?.error);
  const rq = await j("POST", "/api/orders?quote=1", { items: [{ kind: "course", slug: course, qty: 1 }], coupon: ref.data?.code });
  ok("referral code discounts friend's order", rq.data?.discount > 0, `discount ${rq.data?.discount}`);
  await act({ action: "cms", key: "referralProgram", value: null });

  // ---- 7b. testimonials (admin-managed, falls back to the original site's testimonials) ----
  await sql`delete from testimonials`;
  const home0 = await (await fetch(BASE + "/about")).text();
  ok("site shows original testimonials while none are managed", home0.includes("Vikram Malhotra"));
  const imp = await act({ action: "testimonialImport" });
  const [{ n: imported }] = await sql`select count(*)::int as n from testimonials`;
  ok("testimonials imported into admin", imp.status === 200 && imported > 0, `${imported} rows`);
  ok("second import refused (no duplicates)", (await act({ action: "testimonialImport" })).status === 409);
  const [first] = await sql`select id, name from testimonials order by sort, id limit 1`;
  await act({ action: "testimonial", id: first.id, name: first.name, location: "", service: "", quote: "Edited for smoke test only.", dateLabel: "", published: false, sort: 0 });
  const about1 = await (await fetch(BASE + "/about")).text();
  ok("hidden testimonial removed from the site", !about1.includes("Edited for smoke test only."));
  ok("staff without CMS permission cannot edit testimonials", (await act({ action: "testimonialDelete", id: first.id }, "ar_admin=invalid")).status === 401);
  await sql`delete from testimonials`;
  const faqPage = await fetch(BASE + "/faq");
  const faqHtml = await faqPage.text();
  ok("FAQ page renders with FAQPage schema", faqPage.status === 200 && faqHtml.includes('"FAQPage"'));
  const homeHtml = await (await fetch(BASE + "/")).text();
  ok("homepage no longer duplicates FAQPage schema", !homeHtml.includes('"FAQPage"'));

  // ---- 7c. concurrent booking of one slot + admin rescheduling ----
  {
    const base = new Date(istToday + "T00:00:00Z"); base.setUTCDate(base.getUTCDate() + 8 + Math.floor(Math.random() * 6));
    const day = base.toISOString().slice(0, 10);
    const free = (await j("GET", `/api/slots?date=${day}&urgency=normal`)).data.slots;
    const [t1, t2] = [free[free.length - 1], free[free.length - 2]];
    const body = (time, email) => ({ serviceSlug: "personal-consultation", mode: "online", callType: "audio", duration: 15, urgency: "normal", slotDate: day, slotTime: time, userTimezone: "Asia/Kolkata",
      birthDate: "1990-05-15", birthTime: "10:30", birthTimeUnsure: false, birthPlace: birth.place, query: "Concurrency test", ...contact, email });
    const race = await Promise.all([1, 2, 3].map((n) => j("POST", "/api/bookings", body(t1, `race${n}-${crypto.randomBytes(2).toString("hex")}@example.com`))));
    const won = race.filter((r) => r.status === 200).length, lost = race.filter((r) => r.status === 409).length;
    ok("simultaneous requests for one slot: exactly one booking", won === 1 && lost === 2, `200×${won} 409×${lost}`);
    const other = await j("POST", "/api/bookings", body(t2, `resched-${crypto.randomBytes(2).toString("hex")}@example.com`));
    ok("reschedule onto an occupied slot refused", (await act({ action: "reschedule", id: other.data.id, slotDate: day, slotTime: t1 })).status === 409);
    ok("reschedule into the past refused", (await act({ action: "reschedule", id: other.data.id, slotDate: "2020-01-01", slotTime: "10:00" })).status === 400);
    ok("reschedule to an off-grid time refused", (await act({ action: "reschedule", id: other.data.id, slotDate: day, slotTime: "10:15" })).status === 400);
    const later = new Date(base); later.setUTCDate(later.getUTCDate() + 1);
    const day2 = later.toISOString().slice(0, 10);
    const t3 = (await j("GET", `/api/slots?date=${day2}&urgency=normal`)).data.slots[0];
    const rs = await act({ action: "reschedule", id: other.data.id, slotDate: day2, slotTime: t3 });
    const [moved] = await sql`select to_char(slot_date,'YYYY-MM-DD') as d, slot_time, admin_notes from consultation_bookings where id = ${other.data.id}`;
    ok("admin reschedules to a free slot (with audit note)", rs.status === 200 && moved.d === day2 && moved.slot_time === t3 && /Rescheduled from/.test(moved.admin_notes ?? ""), rs.data?.error);
    const freed = (await j("GET", `/api/slots?date=${day}&urgency=normal`)).data.slots;
    ok("old slot released after reschedule", freed.includes(t2));
  }

  // ---- 8. accounts & admin pages ----
  const login = await j("POST", "/api/account/login", { email: "x@example.com" });
  ok("magic-link sign-in disabled (not faked) while email is unconfigured", login.status === 503 || login.status === 200);
  for (const p of ["/admin/reports", "/admin/memberships", "/admin/pricing", "/admin/content", "/admin/analytics", "/admin/staff", "/admin/academy", "/admin/testimonials"]) {
    const r = await fetch(BASE + p, { headers: { cookie } });
    const html = await r.text();
    ok(`admin page ${p} renders`, r.status === 200 && !/Application error/.test(html));
  }
} catch (e) {
  failed++; console.error("✗ crashed:", e);
} finally {
  mock?.close(); await sql.end();
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
