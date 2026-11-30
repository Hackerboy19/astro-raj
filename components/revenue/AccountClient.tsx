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
