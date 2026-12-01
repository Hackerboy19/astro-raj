"use client";
import MarketingOptIn, { useOptIn } from "@/components/ui/MarketingOptIn";
import { useState } from "react";
import Link from "next/link";
import { Check, Download, Loader2, Lock } from "lucide-react";
import PlaceSearch, { type Place } from "@/components/kundli/PlaceSearch";
import { Money, usePrices } from "@/lib/prices-client";
import { payWithRazorpay, verifyPayment, verifySubscription } from "@/lib/razorpay-client";

type Birth = { name: string; date: string; time: string; unsure: boolean; place: Place | null };
const empty = (): Birth => ({ name: "", date: "", time: "", unsure: false, place: null });
const toApi = (b: Birth) => ({ name: b.name, date: b.date, time: b.unsure ? "" : b.time, unsure: b.unsure, place: b.place && { label: b.place.label, latitude: b.place.latitude, longitude: b.place.longitude, timezone: b.place.timezone } });

function BirthFields({ value, onChange, idp, title }: { value: Birth; onChange: (b: Birth) => void; idp: string; title: string }) {
  return (
    <fieldset className="grid gap-4 sm:grid-cols-2">
      <legend className="mb-2 font-[family-name:var(--font-display)] text-xl text-gold-bright">{title}</legend>
      <div><label htmlFor={`${idp}-n`} className="label">Full name</label><input id={`${idp}-n`} className="input" value={value.name} onChange={(e) => onChange({ ...value, name: e.target.value })} /></div>
      <div><label htmlFor={`${idp}-d`} className="label">Date of birth</label><input id={`${idp}-d`} type="date" min="1900-01-01" className="input" value={value.date} onChange={(e) => onChange({ ...value, date: e.target.value })} /></div>
      <div><label htmlFor={`${idp}-t`} className="label">Time of birth</label><input id={`${idp}-t`} type="time" disabled={value.unsure} className="input" value={value.time} onChange={(e) => onChange({ ...value, time: e.target.value })} />
        <label className="mt-2 flex items-center gap-2 text-xs text-lavender"><input type="checkbox" checked={value.unsure} onChange={(e) => onChange({ ...value, unsure: e.target.checked })} className="accent-[#a95732]" />Not sure of exact time</label></div>
      <div><label htmlFor={`${idp}-p`} className="label">Place of birth</label><PlaceSearch id={`${idp}-p`} value={value.place} onChange={(p) => onChange({ ...value, place: p })} /></div>
    </fieldset>
  );
}

export function FreeReportForm() {
  const [b, setB] = useState<Birth>(empty());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    if (!b.name || !b.date || (!b.unsure && !b.time) || !b.place) { setErr("Please complete all birth details and pick the place from the list."); return; }
    setBusy(true);
    try {
      const r = await fetch("/api/reports/free", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(toApi(b)) });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? "Could not generate the report");
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement("a"); a.href = url; a.download = `astro-raj-kundli-${b.date}.pdf`; a.click(); URL.revokeObjectURL(url);
      setDone(true);
    } catch (e2) { setErr((e2 as Error).message); } finally { setBusy(false); }
  }
  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      <BirthFields value={b} onChange={setB} idp="free" title="Your birth details" />
      {err && <p role="alert" className="text-sm text-danger">{err}</p>}
      {done && <p role="status" className="flex items-center gap-2 text-sm text-success"><Check className="h-4 w-4" />Your Kundli PDF has been downloaded.</p>}
      <div className="flex flex-wrap items-center gap-4">
        <button disabled={busy} className="btn-gold">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}Download Free Kundli PDF</button>
        <p className="flex items-center gap-1.5 text-xs text-lavender"><Lock className="h-3.5 w-3.5 text-gold" />Generated instantly — birth details are not stored.</p>
      </div>
    </form>
  );
}

export function PaidReportForm({ code, name, needsPartner, inr }: { code: string; name: string; needsPartner: boolean; inr: number }) {
  const { currency } = usePrices();
  const [b, setB] = useState<Birth>(empty());
  const [p, setP] = useState<Birth>(empty());
  const [c, setC] = useState({ email: "", phone: "", country: "", questions: "" });
  const [consent, setConsent] = useState(false);
  const [optIn, setOptIn] = useOptIn();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    if (!b.place || (needsPartner && !p.place)) { setErr("Please pick the place of birth from the list."); return; }
    setBusy(true);
    try {
      const r = await fetch("/api/reports/order", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...optIn, code, currency, birth: toApi(b), partner: needsPartner ? toApi(p) : null, questions: c.questions, name: b.name, email: c.email, phone: c.phone, country: c.country, consent }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "Could not place the order");
      const res = await payWithRazorpay({ ...d.payment, description: name, prefill: { name: b.name, email: c.email, contact: c.phone } });
      await verifyPayment("report", d.id, res);
      setDone(d.id);
    } catch (e2) { setErr((e2 as Error).message); } finally { setBusy(false); }
  }
  if (done) return <div role="status" className="text-center"><div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-gold text-midnight"><Check className="h-6 w-6" /></div><p className="display-md mt-4">Order {done} confirmed</p><p className="mt-2 text-sm text-lavender">Rajat Thakur is preparing your report. You&apos;ll receive a secure download link by email, and it will appear in <Link href="/account" className="text-gold underline">your account</Link>.</p></div>;
  return (
    <form onSubmit={submit} className="space-y-7" noValidate>
      <BirthFields value={b} onChange={setB} idp={`${code}-a`} title={needsPartner ? "Your birth details" : "Birth details"} />
      {needsPartner && <BirthFields value={p} onChange={setP} idp={`${code}-b`} title="Partner's birth details" />}
      <div className="grid gap-4 sm:grid-cols-3">
        <div><label htmlFor={`${code}-e`} className="label">Email</label><input id={`${code}-e`} type="email" required className="input" value={c.email} onChange={(e) => setC({ ...c, email: e.target.value })} /></div>
        <div><label htmlFor={`${code}-ph`} className="label">Phone / WhatsApp</label><input id={`${code}-ph`} type="tel" required className="input" value={c.phone} onChange={(e) => setC({ ...c, phone: e.target.value })} /></div>
        <div><label htmlFor={`${code}-c`} className="label">Country</label><input id={`${code}-c`} className="input" value={c.country} onChange={(e) => setC({ ...c, country: e.target.value })} /></div>
      </div>
      <div><label htmlFor={`${code}-q`} className="label">Questions for Rajat Thakur (optional)</label><textarea id={`${code}-q`} rows={3} className="input" value={c.questions} onChange={(e) => setC({ ...c, questions: e.target.value })} /></div>
      <label className="flex gap-2 text-xs text-lavender"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 accent-[#a95732]" /><span>I agree to the <Link href="/terms-and-conditions" className="text-gold underline">Terms</Link> and <Link href="/refund-policy" className="text-gold underline">Refund Policy</Link>.</span></label>
      <MarketingOptIn value={optIn} onChange={setOptIn} />
      {err && <p role="alert" className="text-sm text-danger">{err}</p>}
      <button disabled={busy} className="btn-gold">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}Order & Pay <Money k={`report:${code}`} inr={inr} showCompare={false} /></button>
    </form>
  );
}

export function MembershipBuy({ plan, name, inr }: { plan: string; name: string; inr: number }) {
  const { currency } = usePrices();
  const [f, setF] = useState({ name: "", email: "", phone: "", country: "" });
  const [consent, setConsent] = useState(false);
  const [optIn, setOptIn] = useOptIn();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);
  if (done) return <p role="status" className="flex items-center gap-2 text-sm text-success"><Check className="h-4 w-4" />Welcome — your {name} membership is active. <Link href="/account" className="text-gold underline">Open your account</Link></p>;
  return (
    <form className="space-y-3" onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setErr("");
      try {
        const r = await fetch("/api/memberships", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plan, currency, ...f, consent, ...optIn }) });
        const d = await r.json(); if (!r.ok) throw new Error(d.error ?? "Could not start membership");
        const res = await payWithRazorpay({ ...d.payment, description: `${name} membership`, prefill: { name: f.name, email: f.email, contact: f.phone } });
        if (d.recurring) await verifySubscription(d.id, res); else await verifyPayment("membership", d.id, res);
        setDone(true);
      } catch (e2) { setErr((e2 as Error).message); } finally { setBusy(false); }
    }}>
      {(["name", "email", "phone", "country"] as const).map((k) => <input key={k} aria-label={k} placeholder={k === "phone" ? "Phone / WhatsApp" : k[0].toUpperCase() + k.slice(1)} type={k === "email" ? "email" : k === "phone" ? "tel" : "text"} required={k !== "country"} className="input" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />)}
      <label className="flex gap-2 text-xs text-lavender"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 accent-[#a95732]" />I agree to the Terms and Refund Policy.</label>
      <MarketingOptIn value={optIn} onChange={setOptIn} />
      {err && <p role="alert" className="text-xs text-danger">{err}</p>}
      <button disabled={busy} className="btn-gold w-full">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}Join for <Money k={`membership:${plan}`} inr={inr} showCompare={false} /></button>
    </form>
  );
}
