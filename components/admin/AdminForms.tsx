"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

async function post(body: unknown) {
  const r = await fetch("/api/admin/action", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error ?? "Action failed");
}
function useRun() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = (body: unknown, okText = "Saved") => start(async () => {
    setMsg(null);
    try { await post(body); setMsg({ ok: true, text: okText }); router.refresh(); } catch (e) { setMsg({ ok: false, text: (e as Error).message }); }
  });
  return { run, pending, msg };
}
const Msg = ({ m }: { m: { ok: boolean; text: string } | null }) => m ? <span role="status" className={`text-xs ${m.ok ? "text-success" : "text-danger"}`}>{m.text}</span> : null;
const inputCls = "rounded-lg border border-gold/20 bg-midnight px-2 py-1.5 text-xs w-full";

/** Edit one sellable item's price in each enabled currency. Empty INR = published catalogue price. */
export function PriceEditor({ k, currencies, current, catalogInr }: { k: string; currencies: string[]; current: Record<string, { amount: number; compareAt: number | null; active: boolean } | undefined>; catalogInr: number | null }) {
  const { run, pending, msg } = useRun();
  const [vals, setVals] = useState(() => Object.fromEntries(currencies.map((c) => [c, { amount: current[c]?.amount?.toString() ?? "", compareAt: current[c]?.compareAt?.toString() ?? "", active: current[c]?.active ?? true }])));
  return (
    <div className="flex flex-wrap items-end gap-3">
      {currencies.map((c) => (
        <fieldset key={c} className="w-40">
          <legend className="mb-1 text-[10px] uppercase tracking-wider text-lavender">{c}{c === "INR" && catalogInr != null ? ` · published ${catalogInr}` : ""}</legend>
          <div className="flex gap-1">
            <input aria-label={`${k} price ${c}`} inputMode="decimal" placeholder={c === "INR" && catalogInr != null ? String(catalogInr) : "not sold"} value={vals[c].amount} onChange={(e) => setVals((v) => ({ ...v, [c]: { ...v[c], amount: e.target.value } }))} className={inputCls} />
            <input aria-label={`${k} compare-at ${c}`} inputMode="decimal" placeholder="MRP" value={vals[c].compareAt} onChange={(e) => setVals((v) => ({ ...v, [c]: { ...v[c], compareAt: e.target.value } }))} className={inputCls} />
          </div>
          <button type="button" disabled={pending} className="mt-1 text-[11px] text-gold hover:underline"
            onClick={() => run({ action: "price", key: k, currency: c, amount: vals[c].amount === "" ? null : Number(vals[c].amount), compareAt: vals[c].compareAt === "" ? null : Number(vals[c].compareAt), active: true }, vals[c].amount === "" ? "Reset" : "Saved")}>
            {vals[c].amount === "" ? (current[c] ? "Reset to default" : "—") : "Save"}
          </button>
        </fieldset>
      ))}
      {pending && <Loader2 className="h-4 w-4 animate-spin text-gold" />}<Msg m={msg} />
    </div>
  );
}

export function ToggleAction({ body, label, confirmText }: { body: Record<string, unknown>; label: string; confirmText?: string }) {
  const { run, pending, msg } = useRun();
  return <span className="inline-flex items-center gap-2"><button type="button" disabled={pending} onClick={() => (!confirmText || confirm(confirmText)) && run(body)} className="rounded-lg border border-gold/30 px-2.5 py-1 text-xs text-gold hover:bg-gold/10">{pending ? "…" : label}</button><Msg m={msg} /></span>;
}

/** Website content editor — renders inputs from the default value's shape. */
export function CmsEditor({ k, value, defaults }: { k: string; value: unknown; defaults: unknown }) {
  const { run, pending, msg } = useRun();
  const [v, setV] = useState<unknown>(value);
  const field = (path: string, cur: unknown, def: unknown, set: (x: unknown) => void) => {
    if (typeof def === "boolean") return <label key={path} className="flex items-center gap-2 text-xs"><input type="checkbox" checked={Boolean(cur)} onChange={(e) => set(e.target.checked)} />{path}</label>;
    if (typeof def === "number") return <label key={path} className="block text-xs">{path}<input type="number" value={String(cur ?? "")} onChange={(e) => set(Number(e.target.value))} className={inputCls} /></label>;
    if (path === "appliesTo") return <label key={path} className="block text-xs">{path}<select value={String(cur)} onChange={(e) => set(e.target.value)} className={inputCls}><option value="all">all</option><option value="products">products</option><option value="courses">courses</option></select></label>;
    const long = typeof def === "string" && def.length > 80;
    return <label key={path} className="block text-xs">{path}{long ? <textarea rows={3} value={String(cur ?? "")} onChange={(e) => set(e.target.value)} className={inputCls} /> : <input value={String(cur ?? "")} onChange={(e) => set(e.target.value)} className={inputCls} />}</label>;
  };
  return (
    <div className="space-y-2">
      {defaults !== null && typeof defaults === "object"
        ? Object.keys(defaults as object).map((key) => field(key, (v as Record<string, unknown>)[key], (defaults as Record<string, unknown>)[key], (x) => setV((o: unknown) => ({ ...(o as object), [key]: x }))))
        : field("text", v, defaults, setV)}
      <div className="flex items-center gap-3">
        <button type="button" disabled={pending} onClick={() => run({ action: "cms", key: k, value: v })} className="btn-gold px-4 py-1.5 text-xs">{pending ? "Saving…" : "Save & publish"}</button>
        <button type="button" disabled={pending} onClick={() => { setV(defaults); run({ action: "cms", key: k, value: null }, "Reset to default"); }} className="text-xs text-lavender hover:text-gold">Reset to default</button>
        <Msg m={msg} />
      </div>
    </div>
  );
}

export function PlanForm({ plan }: { plan?: { code: string; name: string; summary: string; benefits: string[]; duration_days: number; active: boolean; sort: number; billing?: string; billing_interval?: string | null; razorpay_plan_id?: string | null } }) {
  const { run, pending, msg } = useRun();
  const [f, setF] = useState({ code: plan?.code ?? "", name: plan?.name ?? "", summary: plan?.summary ?? "", benefits: (plan?.benefits ?? []).join("\n"), durationDays: String(plan?.duration_days ?? 365), active: plan?.active ?? false, sort: String(plan?.sort ?? 0), billing: plan?.billing ?? "one_time", billingInterval: plan?.billing_interval ?? "monthly", razorpayPlanId: plan?.razorpay_plan_id ?? "" });
  return (
    <form className="grid gap-2 sm:grid-cols-6" onSubmit={(e) => { e.preventDefault(); run({ action: "plan", code: f.code, name: f.name, summary: f.summary, benefits: f.benefits.split("\n").map((b) => b.trim()).filter(Boolean), durationDays: Number(f.durationDays), active: f.active, sort: Number(f.sort), billing: f.billing, billingInterval: f.billing === "recurring" ? f.billingInterval : null, razorpayPlanId: f.razorpayPlanId || null }); }}>
      <input required disabled={!!plan} placeholder="code (e.g. annual-seeker)" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} className={inputCls} />
      <input required placeholder="Plan name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={`${inputCls} sm:col-span-2`} />
      <input required type="number" min="1" placeholder="Days" value={f.durationDays} onChange={(e) => setF({ ...f, durationDays: e.target.value })} className={inputCls} />
      <input type="number" placeholder="Sort" value={f.sort} onChange={(e) => setF({ ...f, sort: e.target.value })} className={inputCls} />
      <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} />Published</label>
      <select aria-label="Billing" value={f.billing} onChange={(e) => setF({ ...f, billing: e.target.value })} className={`${inputCls} sm:col-span-2`}><option value="one_time">Prepaid period (renew manually)</option><option value="recurring">Auto-renewing (Razorpay Subscriptions)</option></select>
      {f.billing === "recurring" && <><select aria-label="Interval" value={f.billingInterval} onChange={(e) => setF({ ...f, billingInterval: e.target.value })} className={inputCls}><option value="monthly">Monthly</option><option value="yearly">Yearly</option></select>
        <input placeholder="Razorpay plan id (plan_…)" value={f.razorpayPlanId} onChange={(e) => setF({ ...f, razorpayPlanId: e.target.value.trim() })} className={`${inputCls} sm:col-span-3`} /></>}
      {f.billing === "recurring" && <p className="text-[11px] text-lavender sm:col-span-6">Create the plan with the same amount in Razorpay → Subscriptions → Plans, paste its id, and set RAZORPAY_SUBSCRIPTIONS=1. Until then this plan is sold as a prepaid period of the days above.</p>}
      <input placeholder="Short summary" value={f.summary} onChange={(e) => setF({ ...f, summary: e.target.value })} className={`${inputCls} sm:col-span-6`} />
      <textarea rows={3} placeholder="Benefits — one per line" value={f.benefits} onChange={(e) => setF({ ...f, benefits: e.target.value })} className={`${inputCls} sm:col-span-6`} />
      <div className="flex items-center gap-3 sm:col-span-6"><button disabled={pending} className="btn-gold px-4 py-1.5 text-xs">{plan ? "Update plan" : "Create plan"}</button><Msg m={msg} /></div>
    </form>
  );
}

export function LessonForm({ courseSlug, modules, lesson }: { courseSlug: string; modules: string[]; lesson?: { id: number; module_title: string; title: string; video_url: string | null; duration: string | null; sort: number; free_preview: boolean } }) {
  const { run, pending, msg } = useRun();
  const [f, setF] = useState({ moduleTitle: lesson?.module_title ?? modules[0] ?? "", title: lesson?.title ?? "", videoUrl: lesson?.video_url ?? "", duration: lesson?.duration ?? "", sort: String(lesson?.sort ?? 0), freePreview: lesson?.free_preview ?? false });
  return (
    <form className="grid gap-2 sm:grid-cols-12" onSubmit={(e) => { e.preventDefault(); run({ action: "lesson", id: lesson?.id, courseSlug, moduleTitle: f.moduleTitle, title: f.title, videoUrl: f.videoUrl || null, duration: f.duration || null, sort: Number(f.sort), freePreview: f.freePreview }); if (!lesson) setF({ ...f, title: "", videoUrl: "", duration: "" }); }}>
      <input list={`mods-${courseSlug}`} required placeholder="Module" value={f.moduleTitle} onChange={(e) => setF({ ...f, moduleTitle: e.target.value })} className={`${inputCls} sm:col-span-3`} />
      <datalist id={`mods-${courseSlug}`}>{modules.map((m) => <option key={m} value={m} />)}</datalist>
      <input required placeholder="Lesson title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} className={`${inputCls} sm:col-span-3`} />
      <input type="url" placeholder="Video embed URL (YouTube unlisted / Vimeo / Bunny)" value={f.videoUrl} onChange={(e) => setF({ ...f, videoUrl: e.target.value })} className={`${inputCls} sm:col-span-3`} />
      <input placeholder="12:30" value={f.duration} onChange={(e) => setF({ ...f, duration: e.target.value })} className={inputCls} />
      <input type="number" placeholder="Sort" value={f.sort} onChange={(e) => setF({ ...f, sort: e.target.value })} className={inputCls} />
      <label className="flex items-center gap-1 text-[11px]"><input type="checkbox" checked={f.freePreview} onChange={(e) => setF({ ...f, freePreview: e.target.checked })} />Preview</label>
      <div className="flex items-center gap-3 sm:col-span-12"><button disabled={pending} className="rounded-lg border border-gold/30 px-3 py-1 text-xs text-gold">{lesson ? "Update" : "Add lesson"}</button><Msg m={msg} /></div>
    </form>
  );
}

export function CertificateForm({ courses, students }: { courses: { slug: string; title: string }[]; students: { email: string; name: string; course_slug: string }[] }) {
  const { run, pending, msg } = useRun();
  const [sel, setSel] = useState(students[0] ? `${students[0].email}|${students[0].course_slug}` : "");
  const [name, setName] = useState(students[0]?.name ?? "");
  return (
    <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); const [email, courseSlug] = sel.split("|"); run({ action: "certificate", email, name, courseSlug }, "Certificate issued & emailed"); }}>
      <select value={sel} onChange={(e) => { setSel(e.target.value); setName(students.find((s) => `${s.email}|${s.course_slug}` === e.target.value)?.name ?? ""); }} className={`${inputCls} max-w-md`}>
        {students.map((s) => <option key={s.email + s.course_slug} value={`${s.email}|${s.course_slug}`}>{s.name} — {courses.find((c) => c.slug === s.course_slug)?.title ?? s.course_slug}</option>)}
      </select>
      <input required placeholder="Name on certificate" value={name} onChange={(e) => setName(e.target.value)} className={`${inputCls} max-w-xs`} />
      <button disabled={pending || !sel} className="btn-gold px-4 py-1.5 text-xs">Issue certificate</button><Msg m={msg} />
    </form>
  );
}

export function StaffForm({ modules, user }: { modules: readonly (readonly [string, string])[]; user?: { id: number; email: string; name: string; role: string; permissions: string[]; active: boolean } }) {
  const { run, pending, msg } = useRun();
  const [f, setF] = useState({ email: user?.email ?? "", name: user?.name ?? "", role: user?.role ?? "staff", permissions: user?.permissions ?? [], active: user?.active ?? true, password: "" });
  return (
    <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); run({ action: "staff", id: user?.id, ...f, password: f.password || undefined }); setF({ ...f, password: "" }); }}>
      <div className="grid gap-2 sm:grid-cols-5">
        <input required type="email" placeholder="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className={inputCls} />
        <input required placeholder="Full name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={inputCls} />
        <select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })} className={inputCls}><option value="staff">staff (custom modules)</option><option value="manager">manager</option><option value="owner">owner</option></select>
        <input type="password" autoComplete="new-password" placeholder={user ? "New password (optional)" : "Initial password (10+)"} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} className={inputCls} />
        <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} />Active</label>
      </div>
      <fieldset className="flex flex-wrap gap-x-4 gap-y-1">
        <legend className="mb-1 text-[10px] uppercase tracking-wider text-lavender">Module access {f.role !== "staff" && "(role defaults apply when none ticked)"}</legend>
        {modules.map(([m, label]) => (
          <label key={m} className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={f.permissions.includes(m)} onChange={(e) => setF({ ...f, permissions: e.target.checked ? [...f.permissions, m] : f.permissions.filter((x) => x !== m) })} />{label}</label>
        ))}
      </fieldset>
      <div className="flex items-center gap-3"><button disabled={pending} className="btn-gold px-4 py-1.5 text-xs">{user ? "Save user" : "Create user"}</button><Msg m={msg} /></div>
    </form>
  );
}

export function ReportUpload({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <form className="flex items-center gap-2" onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setMsg(null);
      const r = await fetch("/api/admin/reports/upload", { method: "POST", body: new FormData(e.currentTarget) });
      const d = await r.json().catch(() => ({})); setBusy(false);
      setMsg(r.ok ? { ok: true, text: "Uploaded" } : { ok: false, text: d.error ?? "Upload failed" }); if (r.ok) router.refresh();
    }}>
      <input type="hidden" name="id" value={id} />
      <input type="file" name="file" accept="application/pdf" required className="max-w-[180px] text-[11px]" aria-label="Rajat Thakur's report PDF" />
      <button disabled={busy} className="rounded-lg border border-gold/30 px-2.5 py-1 text-xs text-gold">{busy ? "…" : "Upload"}</button><Msg m={msg} />
    </form>
  );
}

export function TestimonialForm({ t }: { t?: { id: number; name: string; location: string; service: string; quote: string; date_label: string; published: boolean; sort: number } }) {
  const { run, pending, msg } = useRun();
  const [f, setF] = useState({ name: t?.name ?? "", location: t?.location ?? "", service: t?.service ?? "", quote: t?.quote ?? "", dateLabel: t?.date_label ?? "", published: t?.published ?? false, sort: String(t?.sort ?? 0) });
  return (
    <form className="grid gap-2 sm:grid-cols-6" onSubmit={(e) => { e.preventDefault(); run({ action: "testimonial", id: t?.id, ...f, sort: Number(f.sort) }, t ? "Saved" : "Added"); if (!t) setF({ ...f, name: "", location: "", service: "", quote: "", dateLabel: "" }); }}>
      <input required placeholder="Client name (as approved)" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={`${inputCls} sm:col-span-2`} />
      <input placeholder="City / country" value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} className={inputCls} />
      <input placeholder="Service" value={f.service} onChange={(e) => setF({ ...f, service: e.target.value })} className={inputCls} />
      <input placeholder="Date (e.g. March 2026)" value={f.dateLabel} onChange={(e) => setF({ ...f, dateLabel: e.target.value })} className={inputCls} />
      <input type="number" placeholder="Sort" value={f.sort} onChange={(e) => setF({ ...f, sort: e.target.value })} className={inputCls} />
      <textarea required rows={3} placeholder="Testimonial text exactly as the client approved it" value={f.quote} onChange={(e) => setF({ ...f, quote: e.target.value })} className={`${inputCls} sm:col-span-6`} />
      <div className="flex flex-wrap items-center gap-3 sm:col-span-6">
        <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={f.published} onChange={(e) => setF({ ...f, published: e.target.checked })} />Published (client consent confirmed)</label>
        <button disabled={pending} className="btn-gold px-4 py-1.5 text-xs">{t ? "Save" : "Add testimonial"}</button>
        {t && <button type="button" disabled={pending} onClick={() => { if (confirm("Delete this testimonial permanently?")) run({ action: "testimonialDelete", id: t.id }, "Deleted"); }} className="rounded-lg border border-danger/40 px-3 py-1.5 text-xs text-danger">Delete</button>}
        <Msg m={msg} />
      </div>
    </form>
  );
}

export function TestimonialImport() {
  const { run, pending, msg } = useRun();
  return (
    <div className="flex items-center gap-3">
      <button disabled={pending} onClick={() => run({ action: "testimonialImport" }, "Imported — you can now edit them")} className="btn-gold px-4 py-1.5 text-xs">Import the {""}testimonials currently on the site</button>
      <Msg m={msg} />
    </div>
  );
}

/** Quiz editor. Format per question block (blank line between questions):
 *  Q: question text
 *  - wrong option
 *  * correct option        */
const quizToText = (qs: { q: string; options: string[]; answer: number }[]) => qs.map((x) => [`Q: ${x.q}`, ...x.options.map((o, i) => `${i === x.answer ? "*" : "-"} ${o}`)].join("\n")).join("\n\n");
const textToQuiz = (t: string) => t.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean).map((b) => {
  const lines = b.split("\n").map((l) => l.trim()).filter(Boolean);
  const q = (lines.find((l) => /^q:/i.test(l)) ?? lines[0]).replace(/^q:\s*/i, "");
  const opts = lines.filter((l) => /^[-*]\s/.test(l));
  return { q, options: opts.map((o) => o.slice(2).trim()), answer: Math.max(0, opts.findIndex((o) => o.startsWith("*"))) };
});

export function QuizForm({ courseSlug, quiz }: { courseSlug: string; quiz?: { id: number; title: string; pass_percent: number; sort: number; questions: { q: string; options: string[]; answer: number }[] } }) {
  const { run, pending, msg } = useRun();
  const [f, setF] = useState({ title: quiz?.title ?? "", passPercent: String(quiz?.pass_percent ?? 70), sort: String(quiz?.sort ?? 0), text: quiz ? quizToText(quiz.questions) : "Q: \n- \n* \n- " });
  return (
    <form className="grid gap-2 sm:grid-cols-6" onSubmit={(e) => { e.preventDefault(); run({ action: "quiz", id: quiz?.id, courseSlug, title: f.title, passPercent: Number(f.passPercent), sort: Number(f.sort), questions: textToQuiz(f.text) }, quiz ? "Saved" : "Quiz added"); }}>
      <input required placeholder="Quiz title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} className={`${inputCls} sm:col-span-4`} />
      <input type="number" min="1" max="100" aria-label="Pass mark %" value={f.passPercent} onChange={(e) => setF({ ...f, passPercent: e.target.value })} className={inputCls} />
      <input type="number" aria-label="Sort" value={f.sort} onChange={(e) => setF({ ...f, sort: e.target.value })} className={inputCls} />
      <textarea rows={8} required value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} className={`${inputCls} font-mono sm:col-span-6`} aria-label="Questions" />
      <p className="text-[11px] text-lavender sm:col-span-6">One block per question: “Q: question”, then options starting with “- ”; mark the correct one with “* ”. Leave a blank line between questions.</p>
      <div className="flex items-center gap-3 sm:col-span-6"><button disabled={pending} className="btn-gold px-4 py-1.5 text-xs">{quiz ? "Save quiz" : "Add quiz"}</button><Msg m={msg} /></div>
    </form>
  );
}

export function AssignmentForm({ courseSlug, a }: { courseSlug: string; a?: { id: number; title: string; brief: string; sort: number } }) {
  const { run, pending, msg } = useRun();
  const [f, setF] = useState({ title: a?.title ?? "", brief: a?.brief ?? "", sort: String(a?.sort ?? 0) });
  return (
    <form className="grid gap-2 sm:grid-cols-6" onSubmit={(e) => { e.preventDefault(); run({ action: "assignment", id: a?.id, courseSlug, title: f.title, brief: f.brief, sort: Number(f.sort) }, a ? "Saved" : "Assignment added"); }}>
      <input required placeholder="Assignment title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} className={`${inputCls} sm:col-span-5`} />
      <input type="number" aria-label="Sort" value={f.sort} onChange={(e) => setF({ ...f, sort: e.target.value })} className={inputCls} />
      <textarea rows={3} required placeholder="What the student should do" value={f.brief} onChange={(e) => setF({ ...f, brief: e.target.value })} className={`${inputCls} sm:col-span-6`} />
      <div className="flex items-center gap-3 sm:col-span-6"><button disabled={pending} className="btn-gold px-4 py-1.5 text-xs">{a ? "Save" : "Add assignment"}</button><Msg m={msg} /></div>
    </form>
  );
}

export function SubmissionReview({ id }: { id: number }) {
  const { run, pending, msg } = useRun();
  const [fb, setFb] = useState("");
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input placeholder="Feedback (optional)" value={fb} onChange={(e) => setFb(e.target.value)} className={`${inputCls} min-w-48 flex-1`} />
      <button disabled={pending} onClick={() => run({ action: "submissionReview", id, status: "approved", feedback: fb }, "Approved")} className="btn-gold px-3 py-1.5 text-xs">Approve</button>
      <button disabled={pending} onClick={() => run({ action: "submissionReview", id, status: "needs_changes", feedback: fb }, "Sent back")} className="rounded-lg border border-line px-3 py-1.5 text-xs">Needs changes</button>
      <Msg m={msg} />
    </div>
  );
}

export function RunAction({ body, label, done }: { body: Record<string, unknown>; label: string; done: string }) {
  const { run, pending, msg } = useRun();
  return <span className="inline-flex items-center gap-3"><button disabled={pending} onClick={() => run(body, done)} className="btn-gold px-4 py-1.5 text-xs">{pending ? "Working…" : label}</button><Msg m={msg} /></span>;
}
