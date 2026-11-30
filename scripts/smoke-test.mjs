#!/usr/bin/env node
/**
 * End-to-end backend smoke test.
 *   BASE_URL=http://localhost:3000 RAZORPAY_KEY_SECRET=… ADMIN_PASSWORD=… STAFF_PASSWORD=… RAZORPAY_WEBHOOK_SECRET=… node scripts/smoke-test.mjs
 * Requires the app to run with a database. With MOCK_RAZORPAY=1 it also starts a local mock gateway on :3200
 * (start the app with RAZORPAY_API_BASE=http://localhost:3200 RAZORPAY_API_BASE_ALLOW=1).
 * Never run the payment portion against live Razorpay keys.
 */
import crypto from "node:crypto";
import http from "node:http";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const SECRET = process.env.RAZORPAY_KEY_SECRET ?? "";
let failed = 0, passed = 0;
const ok = (name, cond, extra = "") => { cond ? passed++ : failed++; console.log(`${cond ? "✓" : "✗"} ${name}${extra ? " — " + extra : ""}`); };
const j = async (method, path, body, headers = {}) => {
  const r = await fetch(BASE + path, { method, headers: { "Content-Type": "application/json", "x-forwarded-for": `10.0.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`, ...headers }, body: body ? JSON.stringify(body) : undefined, redirect: "manual" });
  let data = null; try { data = await r.json(); } catch { /* html */ }
  return { status: r.status, data, headers: r.headers };
};
const sig = (o, p) => crypto.createHmac("sha256", SECRET).update(`${o}|${p}`).digest("hex");

// ---- mock Razorpay ----
let mock;
if (process.env.MOCK_RAZORPAY === "1") {
  mock = http.createServer((req, res) => {
    let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => {
      res.setHeader("Content-Type", "application/json");
      if (req.url === "/v1/orders") { const p = JSON.parse(b); return res.end(JSON.stringify({ id: "order_" + crypto.randomBytes(6).toString("hex"), amount: p.amount, currency: p.currency, receipt: p.receipt, status: "created" })); }
      const m = req.url.match(/^\/v1\/payments\/([^/]+)\/refund$/);
      if (m) { const p = b ? JSON.parse(b) : {}; return res.end(JSON.stringify({ id: "rfnd_" + crypto.randomBytes(5).toString("hex"), amount: p.amount ?? 210000, status: "processed" })); }
      res.statusCode = 404; res.end("{}");
    });
  }).listen(3200);
}

const istToday = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
const addDays = (iso, n) => { const d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const slotDate = addDays(istToday, 8);

try {
  // 1. slots
  const slots = await j("GET", `/api/slots?date=${slotDate}&urgency=normal`);
  ok("slots available for day +8", slots.status === 200 && slots.data.slots.length > 0, `${slots.data?.slots?.length} slots`);
  const outOfWindow = await j("GET", `/api/slots?date=${addDays(istToday, 2)}&urgency=normal`);
  ok("normal booking window enforced (day +2 has no slots)", outOfWindow.data.slots.length === 0);

  // 2. validation
  const bad = await j("POST", "/api/bookings", { serviceSlug: "personal-consultation", mode: "online" });
  ok("invalid booking rejected with field errors", bad.status === 422 && bad.data.fields);

  const booking = {
    serviceSlug: "personal-consultation", mode: "online", callType: "video", duration: 30, urgency: "normal", slotDate, slotTime: slots.data.slots[0],
    userTimezone: "Europe/London", birthDate: "1990-05-15", birthTime: "10:30", birthTimeUnsure: false,
    birthPlace: { label: "Rishikesh, Uttarakhand, India", latitude: 30.1087, longitude: 78.2971, timezone: "Asia/Kolkata" },
    query: "Career change timing and marriage prospects", name: "Smoke Test", email: "smoke@example.com", phone: "+91 98765 43210", country: "India", consent: true,
    price: 1, amount: 1, // must be ignored by the server
  };
  const b1 = await j("POST", "/api/bookings", booking);
  ok("consultation booking created", b1.status === 200 && b1.data.id?.startsWith("AR-C-"), b1.data?.error ?? b1.data?.id);
  ok("server-side price from matrix (video 30 normal = ₹5,100)", b1.data?.amount === 5100);
  ok("razorpay order returned", !!b1.data?.payment?.orderId);

  const dup = await j("POST", "/api/bookings", booking);
  ok("double-booking same slot blocked", dup.status === 409);

  if (b1.data?.payment && SECRET) {
    const pay = "pay_" + crypto.randomBytes(6).toString("hex");
    const badSig = await j("POST", "/api/payments/verify", { entity: "consultation", id: b1.data.id, razorpay_order_id: b1.data.payment.orderId, razorpay_payment_id: pay, razorpay_signature: "deadbeef" });
    ok("forged payment signature rejected", badSig.status === 400);
    const v = await j("POST", "/api/payments/verify", { entity: "consultation", id: b1.data.id, razorpay_order_id: b1.data.payment.orderId, razorpay_payment_id: pay, razorpay_signature: sig(b1.data.payment.orderId, pay) });
    ok("valid payment verified", v.status === 200 && v.data.ok);
    const v2 = await j("POST", "/api/payments/verify", { entity: "consultation", id: b1.data.id, razorpay_order_id: b1.data.payment.orderId, razorpay_payment_id: pay, razorpay_signature: sig(b1.data.payment.orderId, pay) });
    ok("verification idempotent", v2.status === 200);
    const wrongEntity = await j("POST", "/api/payments/verify", { entity: "order", id: b1.data.id, razorpay_order_id: b1.data.payment.orderId, razorpay_payment_id: pay, razorpay_signature: sig(b1.data.payment.orderId, pay) });
    ok("payment cannot be applied to another entity", wrongEntity.status === 404);
    globalThis.__payId = pay;
  }

  // 3. offline consultation request
  const offDate = addDays(istToday, 3 + Math.floor(Math.random() * 25));
  const offSlots = await j("GET", `/api/slots?date=${offDate}&urgency=offline`);
  const offTime = offSlots.data.slots[Math.floor(Math.random() * offSlots.data.slots.length)];
  const off = await j("POST", "/api/bookings", { ...booking, mode: "offline", callType: undefined, duration: undefined, urgency: undefined, slotDate: offDate, slotTime: offTime });
  ok("offline consultation request saved without payment", off.status === 200 && off.data.payment === null, off.data?.error);

  // 4. service booking (pooja)
  const sb = await j("POST", "/api/service-bookings", { serviceSlug: "baglamukhi-brahmastra-pooja", mode: "online", gotra: "Kashyap", sankalpNames: "Smoke Test", intention: "Peace", name: "Smoke Test", email: "smoke@example.com", phone: "+91 98765 43210", consent: true });
  ok("pooja booking request saved", sb.status === 200 && sb.data.id?.startsWith("AR-S-"), sb.data?.error);

  // 5. enquiry + honeypot
  const en = await j("POST", "/api/enquiries", { type: "contact", name: "Smoke Test", email: "smoke@example.com", message: "Testing the contact form" });
  ok("contact enquiry saved", en.status === 200 && en.data.ok);

  // 6. admin auth & roles
  const anon = await j("POST", "/api/admin/action", { action: "enquiry", id: 1, status: "resolved" });
  ok("admin API rejects anonymous", anon.status === 401);
  const adminPage = await fetch(BASE + "/admin", { redirect: "manual" });
  ok("admin dashboard redirects anonymous to login", [307, 308, 302, 303].includes(adminPage.status) || (await adminPage.text()).includes("Admin Portal"));
  const wrong = await j("POST", "/api/admin/login", { password: "nope" });
  ok("wrong admin password rejected", wrong.status === 401);
  const staff = await j("POST", "/api/admin/login", { password: process.env.STAFF_PASSWORD });
  const staffCookie = (staff.headers.get("set-cookie") ?? "").split(";")[0];
  const staffCoupon = await j("POST", "/api/admin/action", { action: "coupon", code: "STAFFTRY", type: "percent", value: 10, appliesTo: "all" }, { cookie: staffCookie });
  ok("staff cannot create coupons (owner-only)", staffCoupon.status === 403);
  const owner = await j("POST", "/api/admin/login", { password: process.env.ADMIN_PASSWORD });
  const cookie = (owner.headers.get("set-cookie") ?? "").split(";")[0];
  ok("owner login sets session cookie", owner.status === 200 && cookie.startsWith("ar_admin="));
  const tampered = await j("POST", "/api/admin/action", { action: "enquiry", id: 1, status: "resolved" }, { cookie: cookie.replace("owner.", "staff.") });
  ok("tampered session cookie rejected", tampered.status === 401);

  const code = "SMOKE" + crypto.randomBytes(2).toString("hex").toUpperCase();
  const cc = await j("POST", "/api/admin/action", { action: "coupon", code, type: "percent", value: 10, appliesTo: "products", minAmount: 0 }, { cookie });
  ok("owner creates coupon", cc.status === 200, cc.data?.error);

  // 7. orders with coupon + course enrolment
  const items = [{ kind: "product", slug: "black-opal", qty: 2 }, { kind: "course", slug: "basic-numerology-course", qty: 3 }];
  const quote = await j("POST", "/api/orders?quote=1", { items, coupon: code, country: "India" });
  ok("quote: course qty forced to 1", quote.data?.lines?.find((l) => l.kind === "course")?.qty === 1);
  const expectedDiscount = Math.round(8999.25 * 2 * 0.1 * 100) / 100;
  ok("quote: 10% coupon on products only", Math.abs((quote.data?.discount ?? 0) - expectedDiscount) < 0.01, `discount ${quote.data?.discount}`);
  const order = await j("POST", "/api/orders", { items, coupon: code, name: "Smoke Test", email: "smoke@example.com", phone: "+91 98765 43210",
    address: { line1: "Shisham Jhari", city: "Rishikesh", state: "Uttarakhand", postalCode: "249137", country: "India" }, consent: true });
  ok("order created with payment", order.status === 200 && order.data?.payment?.orderId, order.data?.error);
  if (order.data?.payment && SECRET) {
    const pay = "pay_" + crypto.randomBytes(6).toString("hex");
    const v = await j("POST", "/api/payments/verify", { entity: "order", id: order.data.id, razorpay_order_id: order.data.payment.orderId, razorpay_payment_id: pay, razorpay_signature: sig(order.data.payment.orderId, pay) });
    ok("order payment verified", v.status === 200);
    globalThis.__orderPay = pay;
  }
  const intl = await j("POST", "/api/orders", { items: [{ kind: "product", slug: "black-opal", qty: 1 }], name: "Smoke Intl", email: "intl@example.com", phone: "+44 20 7946 0000",
    address: { line1: "1 Test St", city: "London", state: "Greater London", postalCode: "SW1A 1AA", country: "United Kingdom" }, consent: true });
  ok("international physical order → shipping quote, no payment", intl.status === 200 && intl.data.status === "awaiting_shipping_quote" && intl.data.payment === null, intl.data?.error);
  const oos = await j("POST", "/api/orders?quote=1", { items: [{ kind: "product", slug: "not-a-product", qty: 1 }] });
  ok("unknown product rejected", oos.status === 400);

  // 8. inventory override changes server price
  const ovr = await j("POST", "/api/admin/action", { action: "override", slug: "black-opal", price: 8500, inStock: true }, { cookie });
  const q2 = await j("POST", "/api/orders?quote=1", { items: [{ kind: "product", slug: "black-opal", qty: 1 }], country: "India" });
  ok("price override applied at checkout", ovr.status === 200 && q2.data?.subtotal === 8500, `subtotal ${q2.data?.subtotal}`);
  await j("POST", "/api/admin/action", { action: "override", slug: "black-opal", price: null, inStock: null }, { cookie });

  // 9. refund (owner) via mock gateway
  if (globalThis.__payId && process.env.MOCK_RAZORPAY === "1") {
    const rf = await j("POST", "/api/admin/action", { action: "refund", paymentId: globalThis.__payId, amount: 100 }, { cookie });
    ok("partial refund recorded", rf.status === 200, rf.data?.error);
    const over = await j("POST", "/api/admin/action", { action: "refund", paymentId: globalThis.__payId, amount: 999999 }, { cookie });
    ok("over-refund blocked", over.status === 400);
  }

  // 10. webhook signature
  const raw = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: { id: "pay_x", order_id: "order_none", notes: {} } } } });
  const whBad = await fetch(BASE + "/api/payments/webhook", { method: "POST", headers: { "x-razorpay-signature": "bad" }, body: raw });
  ok("webhook with bad signature rejected", whBad.status === 401);
  if (process.env.RAZORPAY_WEBHOOK_SECRET) {
    const s = crypto.createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET).update(raw).digest("hex");
    const wh = await fetch(BASE + "/api/payments/webhook", { method: "POST", headers: { "x-razorpay-signature": s }, body: raw });
    ok("webhook with valid signature accepted", wh.status === 200);
  }

  // 11. admin pages render with data
  for (const p of ["/admin", "/admin/bookings", "/admin/rituals", "/admin/orders", "/admin/payments", "/admin/customers", "/admin/enquiries", "/admin/academy", "/admin/inventory", "/admin/coupons", "/admin/settings"]) {
    const r = await fetch(BASE + p, { headers: { cookie } });
    const html = await r.text();
    ok(`admin page ${p} renders`, r.status === 200 && !html.includes("DATABASE_URL is not configured") && !/Application error/.test(html));
  }
} catch (e) {
  failed++; console.error("✗ crashed:", e);
} finally {
  mock?.close();
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
