"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Loader2, Mail } from "lucide-react";

export function AccountLogin({ expired }: { expired?: boolean }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [err, setErr] = useState(expired ? "That sign-in link has expired or was already used. Request a new one." : "");
  if (state === "sent") return <p role="status" className="flex items-start gap-3 text-sm text-lavender"><Mail className="h-5 w-5 shrink-0 text-gold" />If <strong className="text-ivory">{email}</strong> has an Astro Raj purchase, a sign-in link is on its way. It works once and expires in 20 minutes.</p>;
  return (
    <form className="space-y-3" onSubmit={async (e) => {
      e.preventDefault(); setState("busy"); setErr("");
      const r = await fetch("/api/account/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setErr(d.error ?? "Could not send the link"); setState("idle"); } else setState("sent");
    }}>
      <label htmlFor="acc-email" className="label">Email used for your purchase</label>
      <input id="acc-email" type="email" required autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
      {err && <p role="alert" className="text-sm text-danger">{err}</p>}
      <button disabled={state === "busy"} className="btn-gold w-full">{state === "busy" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}Email me a sign-in link</button>
    </form>
  );
}

export function SignOut() {
  const router = useRouter();
  return <button onClick={async () => { await fetch("/api/account/logout", { method: "POST" }); router.refresh(); }} className="text-xs text-lavender hover:text-gold">Sign out</button>;
}

export function ReferralBox({ initial, percent }: { initial: string | null; percent: number }) {
  const [code, setCode] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [err, setErr] = useState("");
  if (!code) return (
    <div>
      <button disabled={busy} onClick={async () => { setBusy(true); const r = await fetch("/api/account/referral", { method: "POST" }); const d = await r.json(); setBusy(false); if (r.ok) setCode(d.code); else setErr(d.error); }} className="btn-ghost text-xs">Create my referral code</button>
      {err && <p className="mt-2 text-xs text-danger">{err}</p>}
    </div>
  );
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="rounded-xl border border-gold/40 bg-gold/10 px-4 py-2 font-mono text-lg text-gold-bright">{code}</span>
      <button onClick={() => { navigator.clipboard.writeText(code); setCopied(true); }} className="inline-flex items-center gap-1 text-xs text-gold">{copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}{copied ? "Copied" : "Copy"}</button>
      <span className="text-xs text-lavender">Friends get {percent}% off at checkout with your code.</span>
    </div>
  );
}

export function LessonComplete({ lessonId, done }: { lessonId: number; done: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button disabled={busy} onClick={async () => { setBusy(true); await fetch("/api/account/progress", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lessonId, done: !done }) }); setBusy(false); router.refresh(); }}
      className={done ? "btn-ghost text-xs" : "btn-gold text-xs"}>{busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}{done ? "Completed — undo" : "Mark lesson complete"}</button>
  );
}

export function ProfileForm({ initial }: { initial: { name: string; phone: string; marketingEmail: boolean; marketingWhatsapp: boolean; reminders: boolean } }) {
  const [f, setF] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form className="space-y-3" onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setMsg(null);
      const r = await fetch("/api/account/profile", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
      const d = await r.json().catch(() => ({})); setBusy(false);
      setMsg(r.ok ? { ok: true, t: "Saved" } : { ok: false, t: d.error ?? "Could not save" });
    }}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs text-lavender">Name<input className="input mt-1" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <label className="text-xs text-lavender">Phone / WhatsApp<input className="input mt-1" type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
      </div>
      <fieldset className="space-y-2 text-sm">
        <legend className="mb-1 text-xs uppercase tracking-[0.14em] text-lavender">Notifications</legend>
        <label className="flex gap-2.5"><input type="checkbox" className="mt-1 accent-[#a95732]" checked={f.reminders} onChange={(e) => setF({ ...f, reminders: e.target.checked })} /><span>Reminders about my bookings, courses and membership renewal</span></label>
        <label className="flex gap-2.5"><input type="checkbox" className="mt-1 accent-[#a95732]" checked={f.marketingEmail} onChange={(e) => setF({ ...f, marketingEmail: e.target.checked })} /><span>Guidance, festival dates and offers by email</span></label>
        <label className="flex gap-2.5"><input type="checkbox" className="mt-1 accent-[#a95732]" checked={f.marketingWhatsapp} onChange={(e) => setF({ ...f, marketingWhatsapp: e.target.checked })} /><span>Updates and offers on WhatsApp</span></label>
      </fieldset>
      <div className="flex items-center gap-3"><button disabled={busy} className="btn-gold px-5 py-2 text-sm">{busy ? "Saving…" : "Save preferences"}</button>
        {msg && <span role="status" className={`text-xs ${msg.ok ? "text-success" : "text-danger"}`}>{msg.t}</span>}</div>
    </form>
  );
}

export function SupportForm({ references }: { references: string[] }) {
  const [f, setF] = useState({ topic: "other", reference: "", message: "" });
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form className="space-y-3" onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setMsg(null);
      const r = await fetch("/api/account/support", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
      const d = await r.json().catch(() => ({})); setBusy(false);
      if (r.ok) { setMsg({ ok: true, t: `Request ${d.id} sent — we will reply by email or WhatsApp.` }); setF({ topic: "other", reference: "", message: "" }); }
      else setMsg({ ok: false, t: d.error ?? "Could not send" });
    }}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs text-lavender">Topic
          <select className="input mt-1" value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })}>
            {[["return", "Return an item"], ["refund", "Refund"], ["reschedule", "Reschedule a consultation"], ["report", "A report"], ["course", "A course"], ["membership", "Membership"], ["other", "Something else"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select></label>
        <label className="text-xs text-lavender">Related booking / order
          <select className="input mt-1" value={f.reference} onChange={(e) => setF({ ...f, reference: e.target.value })}>
            <option value="">—</option>{references.map((r) => <option key={r} value={r}>{r}</option>)}
          </select></label>
      </div>
      <label className="block text-xs text-lavender">Message<textarea required minLength={10} rows={3} className="input mt-1" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></label>
      <div className="flex flex-wrap items-center gap-3"><button disabled={busy} className="btn-gold px-5 py-2 text-sm">{busy ? "Sending…" : "Send request"}</button>
        {msg && <span role="status" className={`text-xs ${msg.ok ? "text-success" : "text-danger"}`}>{msg.t}</span>}</div>
    </form>
  );
}

export function CancelMembership({ id, recurring }: { id: string; recurring: boolean }) {
  const [state, setState] = useState<"idle" | "confirm" | "busy" | "done">("idle");
  const [err, setErr] = useState("");
  if (state === "done") return <p role="status" className="text-xs text-success">{recurring ? "Auto-renewal cancelled." : "Noted."} Your benefits continue until the end of the paid period.</p>;
  if (state === "confirm") return (
    <span className="flex flex-wrap items-center gap-2 text-xs">Cancel {recurring ? "auto-renewal" : "renewal"}?
      <button className="rounded-lg border border-danger/40 px-2.5 py-1 text-danger" onClick={async () => {
        setState("busy"); const r = await fetch("/api/account/membership", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
        if (r.ok) setState("done"); else { setErr((await r.json().catch(() => ({}))).error ?? "Could not cancel"); setState("idle"); }
      }}>Yes, cancel</button>
      <button className="rounded-lg border border-line px-2.5 py-1" onClick={() => setState("idle")}>Keep it</button>
    </span>
  );
  return <span className="text-xs"><button className="text-gold underline" disabled={state === "busy"} onClick={() => setState("confirm")}>{recurring ? "Cancel auto-renewal" : "Don't renew"}</button>{err && <span className="ml-2 text-danger">{err}</span>}</span>;
}
