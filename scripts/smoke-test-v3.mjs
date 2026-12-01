#!/usr/bin/env node
/**
 * Monetisation smoke test: consent, attribution, inventory quantities, invoices, transaction log, reconciliation,
 * refunds vs webhooks, recurring memberships (Razorpay Subscriptions), pooja quote payments, customer account,
 * quizzes & assignments, unsubscribe, daily automation, segments and revenue dashboards.
 *
 * Runs against a LOCAL build with a mock Razorpay started by this script on :3200:
 *   app env: RAZORPAY_API_BASE=http://localhost:3200 RAZORPAY_API_BASE_ALLOW=1 RAZORPAY_SUBSCRIPTIONS=1 CRON_SECRET=…
 *   BASE_URL=… DATABASE_URL=… ADMIN_PASSWORD=… RAZORPAY_KEY_SECRET=… RAZORPAY_WEBHOOK_SECRET=… CUSTOMER_SESSION_SECRET=… CRON_SECRET=… node scripts/smoke-test-v3.mjs
 * Never point this at production: it creates test records (…@example.com) and changes settings it then restores.
 */
import crypto from "node:crypto";
import http from "node:http";
import postgres from "postgres";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const SECRET = process.env.RAZORPAY_KEY_SECRET ?? "";
const WH = process.env.RAZORPAY_WEBHOOK_SECRET ?? "";
const CUST = process.env.CUSTOMER_SESSION_SECRET ?? "";
const sql = postgres(process.env.DATABASE_URL, { max: 2 });
let failed = 0, passed = 0;
const ok = (name, cond, extra = "") => { cond ? passed++ : failed++; console.log(`${cond ? "✓" : "✗"} ${name}${extra ? " — " + extra : ""}`); };
const ip = () => `10.3.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;
const j = async (method, path, body, headers = {}) => {
  const r = await fetch(BASE + path, { method, headers: { "Content-Type": "application/json", "x-forwarded-for": ip(), ...headers }, body: body ? JSON.stringify(body) : undefined, redirect: "manual" });
  const buf = Buffer.from(await r.arrayBuffer());
  let data = null; try { data = JSON.parse(buf.toString()); } catch { /* binary */ }
  return { status: r.status, data, buf, headers: r.headers, text: buf.toString() };
};
const sig = (a, b) => crypto.createHmac("sha256", SECRET).update(`${a}|${b}`).digest("hex");
const rnd = () => crypto.randomBytes(3).toString("hex");
const custCookie = (email) => {
  const payload = `${Buffer.from(email).toString("base64url")}.${Math.floor(Date.now() / 1000) + 3600}`;
  return `ar_cust=${payload}.${crypto.createHmac("sha256", "cust:" + CUST).update(payload).digest("base64url")}`;
};
const webhook = (evt) => { const raw = JSON.stringify(evt); return fetch(BASE + "/api/payments/webhook", { method: "POST", headers: { "Content-Type": "application/json", "x-razorpay-signature": crypto.createHmac("sha256", WH).update(raw).digest("hex") }, body: raw }); };
const isPdf = (r) => r.status === 200 && r.buf.subarray(0, 4).toString() === "%PDF";

// ---- mock Razorpay ----
const orders = new Map(), payments = new Map(), captureFor = new Map(), cancelled = new Set();
const mock = http.createServer((req, res) => {
  let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => {
    res.setHeader("Content-Type", "application/json");
    const send = (code, obj) => { res.statusCode = code; res.end(JSON.stringify(obj)); };
    let m;
    if (req.method === "POST" && req.url === "/v1/orders") { const p = JSON.parse(b); const id = "order_" + rnd() + rnd(); orders.set(id, p); return send(200, { id, amount: p.amount, currency: p.currency, receipt: p.receipt, status: "created" }); }
    if ((m = req.url.match(/^\/v1\/orders\/([^/]+)\/payments$/))) { const pid = captureFor.get(m[1]); const o = orders.get(m[1]); return send(200, { items: pid === "FAIL" ? [{ id: "pay_f" + rnd(), order_id: m[1], amount: o?.amount ?? 0, currency: "INR", status: "failed" }] : pid ? [{ id: pid, order_id: m[1], amount: o?.amount ?? 0, currency: "INR", status: "captured" }] : [] }); }
    if ((m = req.url.match(/^\/v1\/payments\/([^/]+)\/refund$/))) { const p = JSON.parse(b || "{}"); return send(200, { id: "rfnd_" + rnd(), amount: p.amount ?? payments.get(m[1])?.amount ?? 0, status: "processed" }); }
    if ((m = req.url.match(/^\/v1\/payments\/([^/]+)$/))) { const p = payments.get(m[1]); return p ? send(200, p) : send(404, { error: { description: "not found" } }); }
    if (req.method === "POST" && req.url === "/v1/subscriptions") { const p = JSON.parse(b); return send(200, { id: "sub_" + rnd() + rnd(), status: "created", plan_id: p.plan_id }); }
    if ((m = req.url.match(/^\/v1\/subscriptions\/([^/]+)\/cancel$/))) { cancelled.add(m[1]); return send(200, { id: m[1], status: "cancelled" }); }
    send(404, { error: { description: "mock: unknown " + req.url } });
  });
}).listen(3200);

const birth = { name: "Smoke Test", date: "1990-05-15", time: "10:30", unsure: false, place: { label: "Rishikesh, Uttarakhand, India", latitude: 30.1087, longitude: 78.2971, timezone: "Asia/Kolkata" } };
const contact = (email) => ({ name: "Smoke Monetise", email, phone: "+91 98765 43210", country: "India", consent: true });

try {
  const owner = await j("POST", "/api/admin/login", { password: process.env.ADMIN_PASSWORD });
  const cookie = (owner.headers.get("set-cookie") ?? "").split(";")[0];
  const act = (body, c = cookie) => j("POST", "/api/admin/action", body, { cookie: c });
  ok("owner login", owner.status === 200);

  // ---------- 1. consent & attribution ----------
  const optIn = `optin-${rnd()}@example.com`, optOut = `optout-${rnd()}@example.com`;
  const o1 = await j("POST", "/api/orders", { items: [{ kind: "course", slug: "basic-numerology-course", qty: 1 }], ...contact(optIn), marketingEmail: true, marketingWhatsapp: false },
    { cookie: `ar_utm=${encodeURIComponent(JSON.stringify({ source: "instagram", medium: "social", campaign: "navratri" }))}; _ga=GA1.1.123456789.1700000000` });
  const o2 = await j("POST", "/api/orders", { items: [{ kind: "course", slug: "basic-numerology-course", qty: 1 }], ...contact(optOut) });
  const [c1] = await sql`select marketing_email, marketing_whatsapp, consent_source, consent_at from customers where email = ${optIn}`;
  const [c2] = await sql`select marketing_email from customers where email = ${optOut}`;
  ok("opt-in recorded with time and source", c1?.marketing_email === true && c1.marketing_whatsapp === false && c1.consent_source === "order-form" && c1.consent_at, JSON.stringify(c1));
  ok("no opt-in → no marketing consent (never pre-ticked)", c2?.marketing_email === false);
  const [att] = await sql`select attribution from payments where entity_id = ${o1.data.id}`;
  ok("campaign attribution stored with the payment", att?.attribution?.source === "instagram" && att.attribution.campaign === "navratri" && att.attribution.ga_cid === "123456789.1700000000", JSON.stringify(att?.attribution));

  // ---------- 2. transaction log, invoice, duplicate verify ----------
  const payId = "pay_" + rnd() + rnd();
  payments.set(payId, { id: payId, order_id: o1.data.payment.orderId, amount: o1.data.payment.amount, status: "captured" });
  const v1 = await j("POST", "/api/payments/verify", { entity: "order", id: o1.data.id, razorpay_order_id: o1.data.payment.orderId, razorpay_payment_id: payId, razorpay_signature: sig(o1.data.payment.orderId, payId) });
  ok("order paid via signed checkout", v1.status === 200);
  const forged = await j("POST", "/api/payments/verify", { entity: "order", id: o2.data.id, razorpay_order_id: o2.data.payment.orderId, razorpay_payment_id: "pay_forged", razorpay_signature: "0".repeat(64) });
  const [o2row] = await sql`select payment_status from orders where id = ${o2.data.id}`;
  ok("forged/redirect-only payment never marks paid", forged.status === 400 && o2row.payment_status === "unpaid");
  await j("POST", "/api/payments/verify", { entity: "order", id: o1.data.id, razorpay_order_id: o1.data.payment.orderId, razorpay_payment_id: payId, razorpay_signature: sig(o1.data.payment.orderId, payId) });
  const ev = await sql`select event from payment_events where razorpay_order_id = ${o1.data.payment.orderId} order by id`;
  ok("transaction log: created → captured → duplicate ignored", JSON.stringify(ev.map((e) => e.event)) === JSON.stringify(["order.created", "payment.captured", "duplicate.ignored"]), ev.map((e) => e.event).join(","));
  const [inv] = await sql`select number, tax from invoices where entity = 'order' and entity_id = ${o1.data.id}`;
  ok("receipt number issued on payment (no GST until configured)", /^AR\/\d{4}-\d{2}\/\d{6}$/.test(inv?.number ?? "") && inv.tax === null, inv?.number);
  ok("customer downloads own invoice", isPdf(await j("GET", `/api/invoices?entity=order&id=${o1.data.id}`, null, { cookie: custCookie(optIn) })));
  ok("other customer cannot download it", (await j("GET", `/api/invoices?entity=order&id=${o1.data.id}`, null, { cookie: custCookie(optOut) })).status === 404);
  ok("invoice requires sign-in", (await j("GET", `/api/invoices?entity=order&id=${o1.data.id}`)).status === 401);
  ok("admin can open any invoice", isPdf(await j("GET", `/api/invoices?entity=order&id=${o1.data.id}`, null, { cookie })));
  // GST only when explicitly configured
  await act({ action: "cms", key: "invoice", value: { legalName: "Test Seller", address: "Rishikesh, Uttarakhand", gstin: "05ABCDE1234F1Z5", gstEnabled: true, gstRatePercent: 18, pricesIncludeTax: true, placeOfSupply: "Uttarakhand" } });
  const o3 = await j("POST", "/api/orders", { items: [{ kind: "course", slug: "basic-numerology-course", qty: 1 }], ...contact(optIn) });
  const p3 = "pay_" + rnd() + rnd();
  await j("POST", "/api/payments/verify", { entity: "order", id: o3.data.id, razorpay_order_id: o3.data.payment.orderId, razorpay_payment_id: p3, razorpay_signature: sig(o3.data.payment.orderId, p3) });
  const [inv3] = await sql`select tax from invoices where entity_id = ${o3.data.id}`;
  ok("tax invoice once GSTIN + rate are configured", inv3?.tax?.gstin === "05ABCDE1234F1Z5" && inv3.tax.rate === 18);
  await act({ action: "cms", key: "invoice", value: null });

  // ---------- 3. reconciliation ----------
  const o4 = await j("POST", "/api/orders", { items: [{ kind: "course", slug: "basic-numerology-course", qty: 1 }], ...contact(optOut) });
  const o5 = await j("POST", "/api/orders", { items: [{ kind: "course", slug: "basic-numerology-course", qty: 1 }], ...contact(optOut) });
  await sql`update payments set created_at = now() - interval '15 minutes' where entity_id in (${o4.data.id}, ${o5.data.id})`;
  const p4 = "pay_" + rnd() + rnd();
  captureFor.set(o4.data.payment.orderId, p4); captureFor.set(o5.data.payment.orderId, "FAIL");
  payments.set(p4, { id: p4, order_id: o4.data.payment.orderId, amount: o4.data.payment.amount, status: "captured" });
  const rec = await act({ action: "reconcile" });
  const [r4] = await sql`select payment_status from orders where id = ${o4.data.id}`;
  const [r5] = await sql`select status from payments where entity_id = ${o5.data.id}`;
  ok("reconciliation confirms a captured payment the callback missed", rec.status === 200 && r4.payment_status === "paid", JSON.stringify(rec.data?.result));
  ok("reconciliation marks all-failed checkouts failed (not paid)", r5.status === "failed");

  // ---------- 4. refunds: admin refund + webhook for same refund counted once ----------
  const rf = await act({ action: "refund", paymentId: payId, amount: 100 });
  const [ev2] = await sql`select payload from payment_events where event = 'refund.applied' and razorpay_payment_id = ${payId} order by id desc limit 1`;
  await webhook({ event: "refund.processed", payload: { refund: { entity: { id: ev2?.payload?.refund_id, payment_id: payId, amount: 10000 } } } });
  const [pr] = await sql`select refunded_amount, status from payments where razorpay_payment_id = ${payId}`;
  ok("partial refund recorded once even when the webhook repeats it", rf.status === 200 && Number(pr.refunded_amount) === 100 && pr.status === "partially_refunded", JSON.stringify(pr));

  // ---------- 5. inventory quantities ----------
  const slug = "black-opal";
  await act({ action: "override", slug, price: null, inStock: null, stockQty: 1 });
  const q2 = await j("POST", "/api/orders?quote=1", { items: [{ kind: "product", slug, qty: 2 }] });
  ok("cannot buy more than quantity on hand", /Only 1/.test(JSON.stringify(q2.data)), JSON.stringify(q2.data));
  const so = await j("POST", "/api/orders", { items: [{ kind: "product", slug, qty: 1 }], ...contact(optOut), address: { line1: "1 Test Road", line2: "", city: "Rishikesh", state: "Uttarakhand", postalCode: "249137", country: "India" } });
  const sp = "pay_" + rnd() + rnd();
  await j("POST", "/api/payments/verify", { entity: "order", id: so.data.id, razorpay_order_id: so.data.payment.orderId, razorpay_payment_id: sp, razorpay_signature: sig(so.data.payment.orderId, sp) });
  const [st] = await sql`select stock_qty from product_overrides where slug = ${slug}`;
  const q0 = await j("POST", "/api/orders?quote=1", { items: [{ kind: "product", slug, qty: 1 }] });
  ok("paid order decrements stock; sold-out item can't be bought", st.stock_qty === 0 && /unavailable/.test(JSON.stringify(q0.data)), `qty ${st.stock_qty} ${JSON.stringify(q0.data)}`);
  const tr = await act({ action: "tracking", id: so.data.id, courier: "India Post", tracking: "EE123456789IN" });
  const acctO = await (await fetch(BASE + "/account", { headers: { cookie: custCookie(optOut) } })).text();
  ok("shipping status + tracking visible in customer's order history", tr.status === 200 && acctO.includes("EE123456789IN") && acctO.includes("shipped"));
  await act({ action: "override", slug, price: null, inStock: null, stockQty: null });

  // ---------- 6. recurring membership (Razorpay Subscriptions) ----------
  const plan = "smk" + rnd();
  const bad = await act({ action: "plan", code: plan, name: "Smoke Monthly", summary: "Test", benefits: ["Unlimited one-to-one consultations"], durationDays: 30, active: true, sort: 9, billing: "recurring", billingInterval: "monthly", razorpayPlanId: "plan_TEST123" });
  ok("plan with unlimited 1:1 consultations is refused", bad.status === 400);
  await act({ action: "plan", code: plan, name: "Smoke Monthly", summary: "Test", benefits: ["Monthly guidance note"], durationDays: 30, active: true, sort: 9, billing: "recurring", billingInterval: "monthly", razorpayPlanId: "plan_TEST123" });
  await act({ action: "price", key: `membership:${plan}`, currency: "INR", amount: 199 });
  const member = `member-${rnd()}@example.com`;
  const ms = await j("POST", "/api/memberships", { plan, ...contact(member) });
  ok("subscription checkout created (no order amount trusted from browser)", ms.status === 200 && ms.data.recurring && /^sub_/.test(ms.data.payment?.subscriptionId ?? ""), ms.data?.error);
  const sub = ms.data.payment.subscriptionId, sp1 = "pay_" + rnd() + rnd();
  payments.set(sp1, { id: sp1, order_id: "order_sub" + rnd(), amount: 19900, status: "captured" });
  const badV = await j("POST", "/api/payments/verify-subscription", { id: ms.data.id, razorpay_payment_id: sp1, razorpay_subscription_id: sub, razorpay_signature: "f".repeat(64) });
  const [m0] = await sql`select status, payment_status from memberships where id = ${ms.data.id}`;
  ok("unverified subscription payment grants no access", badV.status === 400 && m0.payment_status === "unpaid");
  const goodV = await j("POST", "/api/payments/verify-subscription", { id: ms.data.id, razorpay_payment_id: sp1, razorpay_subscription_id: sub, razorpay_signature: crypto.createHmac("sha256", SECRET).update(`${sp1}|${sub}`).digest("hex") });
  const [m1] = await sql`select status, payment_status, expires_at > now() + interval '29 days' as ok from memberships where id = ${ms.data.id}`;
  ok("verified subscription payment activates membership", goodV.status === 200 && m1.status === "active" && m1.ok, JSON.stringify(m1));
  const periodEnd = Math.floor(Date.now() / 1000) + 60 * 86400, sp2 = "pay_" + rnd() + rnd();
  payments.set(sp2, { id: sp2, order_id: "order_sub" + rnd(), amount: 19900, status: "captured" });
  await webhook({ event: "subscription.charged", payload: { subscription: { entity: { id: sub, current_end: periodEnd } }, payment: { entity: { id: sp2, order_id: payments.get(sp2).order_id, amount: 19900 } } } });
  await webhook({ event: "subscription.charged", payload: { subscription: { entity: { id: sub, current_end: periodEnd } }, payment: { entity: { id: sp2, order_id: payments.get(sp2).order_id, amount: 19900 } } } });
  const [m2] = await sql`select renewals, extract(epoch from expires_at)::bigint e from memberships where id = ${ms.data.id}`;
  ok("renewal extends access to the paid period end, counted once", m2.renewals === 1 && Math.abs(Number(m2.e) - periodEnd) < 5, JSON.stringify(m2));
  await webhook({ event: "subscription.halted", payload: { subscription: { entity: { id: sub } } } });
  const [m3] = await sql`select status from memberships where id = ${ms.data.id}`;
  ok("failed renewal → past_due (access kept until paid period ends)", m3.status === "past_due");
  await act({ action: "cms", key: "memberContent", value: { title: "Member corner", body: "Monthly note for members", links: [] } });
  const memberPage = await (await fetch(BASE + "/account", { headers: { cookie: custCookie(member) } })).text();
  const nonMemberPage = await (await fetch(BASE + "/account", { headers: { cookie: custCookie(optOut) } })).text();
  ok("members-only content shown only to a paid, unexpired member", memberPage.includes("Monthly note for members") && !nonMemberPage.includes("Monthly note for members"));
  ok("customer cannot cancel someone else's membership", (await j("POST", "/api/account/membership", { id: ms.data.id }, { cookie: custCookie(optOut) })).status === 404);
  const cx = await j("POST", "/api/account/membership", { id: ms.data.id }, { cookie: custCookie(member) });
  const [m4] = await sql`select cancel_at_period_end, status from memberships where id = ${ms.data.id}`;
  ok("customer cancels auto-renewal at Razorpay; access continues", cx.status === 200 && cancelled.has(sub) && m4.cancel_at_period_end === true && m4.status === "past_due");
  await sql`update memberships set expires_at = now() - interval '1 minute' where id = ${ms.data.id}`;
  const cronBad = await j("GET", "/api/cron/daily");
  const cron = await j("GET", "/api/cron/daily", null, { authorization: `Bearer ${process.env.CRON_SECRET}` });
  const [m5] = await sql`select status from memberships where id = ${ms.data.id}`;
  ok("cron requires its secret", cronBad.status === 401);
  ok("daily automation expires ended memberships", cron.status === 200 && m5.status === "expired", JSON.stringify(cron.data?.result ?? cron.data));
  await act({ action: "plan", code: plan, name: "Smoke Monthly", summary: "Test", benefits: ["Monthly guidance note"], durationDays: 30, active: false, sort: 9, billing: "recurring", billingInterval: "monthly", razorpayPlanId: "plan_TEST123" });
  await act({ action: "price", key: `membership:${plan}`, currency: "INR", amount: null });
  await act({ action: "cms", key: "memberContent", value: null });
  const [draft] = await sql`select active, billing from membership_plans where code = 'premium'`;
  const [draftPrice] = await sql`select amount, active from price_list where key = 'membership:premium'`;
  ok("proposed ₹199/₹499/₹999 plans exist only as unpublished drafts", draft?.active === false && Number(draftPrice?.amount) === 499 && draftPrice.active === false);

  // ---------- 7. pooja: request → confirmed amount → private pay link ----------
  const pj = `pooja-${rnd()}@example.com`;
  const sb = await j("POST", "/api/service-bookings", { serviceSlug: "baglamukhi-brahmastra-pooja", mode: "online", gotra: "Kashyap", sankalpNames: "Smoke", intention: "Peace", ...contact(pj) });
  ok("pooja booking request saved", sb.status === 200, sb.data?.error);
  const sid = sb.data.id;
  await act({ action: "serviceAmount", id: sid, amount: 5100 });
  const [sbr] = await sql`select pay_token, status, amount from service_bookings where id = ${sid}`;
  ok("confirmed amount creates a private payment link", sbr.pay_token?.length > 20 && sbr.status === "confirmed" && Number(sbr.amount) === 5100);
  ok("pay page rejects a wrong token", (await fetch(`${BASE}/pay/${sid}?t=wrongtoken123456`)).status === 404);
  const payPage = await fetch(`${BASE}/pay/${sid}?t=${sbr.pay_token}`);
  ok("pay page shows the confirmed amount", payPage.status === 200 && (await payPage.text()).includes("5,100"));
  ok("payment refused with wrong token", (await j("POST", "/api/service-bookings/pay", { id: sid, token: "x".repeat(24) })).status === 404);
  const spay = await j("POST", "/api/service-bookings/pay", { id: sid, token: sbr.pay_token });
  ok("payment uses the server-side amount", spay.status === 200 && spay.data.payment.amount === 510000);
  const spid = "pay_" + rnd() + rnd();
  await j("POST", "/api/payments/verify", { entity: "service", id: sid, razorpay_order_id: spay.data.payment.orderId, razorpay_payment_id: spid, razorpay_signature: sig(spay.data.payment.orderId, spid) });
  ok("paid booking cannot be paid twice", (await j("POST", "/api/service-bookings/pay", { id: sid, token: sbr.pay_token })).status === 409);
  ok("admin schedules ritual (status + customer notice)", (await act({ action: "status", entity: "service", id: sid, status: "scheduled" })).status === 200);
  const acctP = await (await fetch(BASE + "/account", { headers: { cookie: custCookie(pj) } })).text();
  ok("pooja booking + invoice in customer dashboard", acctP.includes(sid) && acctP.includes("scheduled") && acctP.includes(`entity=service&amp;id=${sid}`));

  // ---------- 8. account: profile, preferences, support ----------
  const pf = await j("POST", "/api/account/profile", { name: "Smoke Renamed", phone: "+91 90000 00000", marketingEmail: true, marketingWhatsapp: true, reminders: false }, { cookie: custCookie(optOut) });
  const [cp] = await sql`select name, marketing_email, marketing_whatsapp, reminders, consent_source from customers where email = ${optOut}`;
  ok("profile + notification preferences saved", pf.status === 200 && cp.name === "Smoke Renamed" && cp.marketing_whatsapp && !cp.reminders && cp.consent_source === "account");
  ok("profile requires sign-in", (await j("POST", "/api/account/profile", { name: "X Y", marketingEmail: false, marketingWhatsapp: false, reminders: true })).status === 401);
  const sup = await j("POST", "/api/account/support", { topic: "return", reference: so.data.id, message: "The mala arrived damaged, please help." }, { cookie: custCookie(optOut) });
  const [enq] = await sql`select topic, reference, type from enquiries where email = ${optOut} order by id desc limit 1`;
  ok("support/return request reaches admin enquiries", sup.status === 200 && enq.type === "support" && enq.topic === "return" && enq.reference === so.data.id);

  // ---------- 9. unsubscribe ----------
  ok("unsubscribe rejects a bad token", (await j("POST", `/api/unsubscribe?e=${encodeURIComponent(optOut)}&t=bad`)).status === 400);
  const tok = crypto.createHmac("sha256", "unsub:" + (process.env.CUSTOMER_SESSION_SECRET || "")).update(optOut).digest("base64url").slice(0, 32);
  const un = await j("POST", `/api/unsubscribe?e=${encodeURIComponent(optOut)}&t=${tok}`);
  const [cu] = await sql`select marketing_email, marketing_whatsapp, unsubscribed_at from customers where email = ${optOut}`;
  ok("unsubscribe withdraws email + WhatsApp consent", un.status === 200 && !cu.marketing_email && !cu.marketing_whatsapp && cu.unsubscribed_at);

  // ---------- 10. academy: quizzes & assignments ----------
  const course = "basic-numerology-course";
  const qz = await act({ action: "quiz", courseSlug: course, title: "Smoke quiz " + rnd(), passPercent: 50, questions: [{ q: "Root number of 29?", options: ["2", "11"], answer: 0 }, { q: "Number of Jupiter?", options: ["3", "8"], answer: 0 }] });
  ok("admin creates quiz", qz.status === 200, qz.data?.error);
  const [quiz] = await sql`select id from course_quizzes where course_slug = ${course} order by id desc limit 1`;
  ok("quiz needs enrolment", (await j("POST", "/api/account/quiz", { quizId: quiz.id, answers: [0, 0] }, { cookie: custCookie(`nobody-${rnd()}@example.com`) })).status === 403);
  const fail = await j("POST", "/api/account/quiz", { quizId: quiz.id, answers: [1, 1] }, { cookie: custCookie(optIn) });
  const pass = await j("POST", "/api/account/quiz", { quizId: quiz.id, answers: [0, 0] }, { cookie: custCookie(optIn) });
  ok("quiz graded on the server", fail.data?.score === 0 && !fail.data.passed && pass.data?.score === 100 && pass.data.passed);
  await act({ action: "lesson", courseSlug: course, moduleTitle: "Module 1", title: "Smoke lesson " + rnd(), videoUrl: null, duration: null, sort: 1, freePreview: false });
  const player = await (await fetch(`${BASE}/account/courses/${course}`, { headers: { cookie: custCookie(optIn) } })).text();
  ok("correct answers never sent to the browser", player.includes("Root number of 29?") && !/"answer":\s*0/.test(player));
  await act({ action: "assignment", courseSlug: course, title: "Smoke assignment " + rnd(), brief: "Calculate your destiny number and explain it." });
  const [asg] = await sql`select id from course_assignments where course_slug = ${course} order by id desc limit 1`;
  const sub1 = await j("POST", "/api/account/assignment", { assignmentId: asg.id, body: "My destiny number is 7 because the digits of my birth date reduce to 7." }, { cookie: custCookie(optIn) });
  const [s1] = await sql`select id from assignment_submissions where assignment_id = ${asg.id}`;
  const rv = await act({ action: "submissionReview", id: Number(s1.id), status: "approved", feedback: "Well explained" });
  const [s2] = await sql`select status, feedback from assignment_submissions where id = ${s1.id}`;
  ok("assignment submitted and reviewed by admin", sub1.status === 200 && rv.status === 200 && s2.status === "approved");
  const acad = await fetch(BASE + "/admin/academy", { headers: { cookie } });
  ok("admin academy shows completion state", acad.status === 200 && (await acad.text()).includes("quizzes"));
  await act({ action: "quizDelete", id: Number(quiz.id) }); await act({ action: "assignmentDelete", id: Number(asg.id) });

  // ---------- 11. reminders run once ----------
  const tomorrow = new Date(Date.now() + 5.5 * 3600e3 + 864e5).toISOString().slice(0, 10);
  const rb = `AR-C-SMK${rnd().toUpperCase()}`;
  await sql`insert into consultation_bookings (id, name, email, phone, service_slug, mode, call_type, duration_minutes, urgency, amount, slot_date, slot_time, birth_date, birth_place, query, status, payment_status)
            values (${rb}, 'Smoke Reminder', ${optIn}, '+919876543210', 'personal-consultation', 'online', 'audio', 15, 'normal', 2100, ${tomorrow}, '19:30', '1990-05-15', ${sql.json(birth.place)}, 'reminder test', 'confirmed', 'paid')`;
  await j("GET", "/api/cron/daily", null, { authorization: `Bearer ${process.env.CRON_SECRET}` });
  await j("GET", "/api/cron/daily", null, { authorization: `Bearer ${process.env.CRON_SECRET}` });
  const rem = await sql`select count(*)::int n from notification_log where kind = 'booking_reminder' and entity_id = ${rb}`;
  ok("consultation reminder scheduled exactly once", rem[0].n === 1);
  await sql`update consultation_bookings set status = 'cancelled' where id = ${rb}`;

  // ---------- 12. segments, dashboards, permissions ----------
  const csv = await fetch(`${BASE}/api/admin/segments?segment=all&channel=email`, { headers: { cookie } });
  const csvText = await csv.text();
  ok("segment export includes only opted-in customers", csv.status === 200 && csvText.includes(optIn) && !csvText.includes(optOut));
  const staffEmail = `staffm-${rnd()}@example.com`;
  await act({ action: "staff", email: staffEmail, name: "Smoke Staff", role: "staff", permissions: ["bookings"], active: true, password: "smoke-pass-123456" });
  const sc = ((await j("POST", "/api/admin/login", { email: staffEmail, password: "smoke-pass-123456" })).headers.get("set-cookie") ?? "").split(";")[0];
  ok("staff without marketing permission cannot export customers", (await fetch(`${BASE}/api/admin/segments?segment=all&channel=email`, { headers: { cookie: sc } })).status === 403);
  ok("staff cannot reconcile payments", (await act({ action: "reconcile" }, sc)).status === 403);
  const [su] = await sql`select id from staff_users where email = ${staffEmail}`;
  await act({ action: "staff", id: Number(su.id), email: staffEmail, name: "Smoke Staff", role: "staff", permissions: [], active: false });
  const [gross] = await sql`select sum(amount)::numeric g from payments where status in ('captured','partially_refunded','refunded') and currency = 'INR' and created_at > now() - interval '30 days'`;
  const rev = await (await fetch(`${BASE}/admin/revenue?days=30`, { headers: { cookie } })).text();
  const expect = "₹" + Number(gross.g).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  ok("revenue dashboard gross equals confirmed payments in the database", rev.includes(expect), expect);
  for (const p of ["/admin/marketing", "/admin/payments", "/admin/memberships", "/admin/revenue?days=365"]) {
    const r = await fetch(BASE + p, { headers: { cookie } });
    ok(`admin ${p} renders`, r.status === 200 && !/Application error/.test(await r.text()));
  }
  ok("annual prediction report type exists but is unpublished", (await sql`select active from report_types where code = 'annual-prediction'`)[0]?.active === false);
} catch (e) {
  failed++; console.error("✗ crashed:", e);
} finally {
  mock.close(); await sql.end();
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
