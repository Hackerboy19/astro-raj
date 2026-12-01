"use client";
import MarketingOptIn, { useOptIn } from "@/components/ui/MarketingOptIn";
import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Check, Loader2, MessageCircle } from "lucide-react";

type Props = { slug: string; title: string; category: string; price: string; online: boolean; offline: boolean; whatsapp: string };

export default function ServiceBookingForm({ slug, title, category, price, online, offline, whatsapp }: Props) {
  const sankalp = category === "puja" || category === "mantra-diksha";
  const vastu = category === "vastu";
  const [mode, setMode] = useState<"online" | "offline">(online ? "online" : "offline");
  const [f, setF] = useState<Record<string, string>>({ country: "India" });
  const [consent, setConsent] = useState(false);
  const [optIn, setOptIn] = useOptIn();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [doneId, setDoneId] = useState("");
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF((p) => ({ ...p, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(""); setErrors({});
    try {
      const r = await fetch("/api/service-bookings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ serviceSlug: slug, mode, ...f, consent, ...optIn }) });
      const d = await r.json();
      if (!r.ok) { setMsg(d.error); setErrors(d.fields ?? {}); return; }
      setDoneId(d.id);
    } catch { setMsg("Network error — please try again."); } finally { setBusy(false); }
  }

  if (doneId) {
    const wa = `${whatsapp.split("?")[0]}?text=${encodeURIComponent(`Hari Om Guruji! I have requested ${title}. Reference: ${doneId}.`)}`;
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-center" role="status">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-gold text-midnight"><Check className="h-7 w-7" /></div>
        <h3 className="display-md mt-5">Request received</h3>
        <p className="mt-2 text-lavender">Reference <strong className="text-gold-bright">{doneId}</strong>. Rajat Thakur&apos;s team will confirm the muhurat, final dakshina and next steps on WhatsApp.</p>
        <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-gold mt-6"><MessageCircle className="h-4 w-4" />Continue on WhatsApp</a>
      </motion.div>
    );
  }

  const input = (k: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, hint?: string) => (
    <div>
      <label htmlFor={`sb-${k}`} className="label">{label}</label>
      <input id={`sb-${k}`} className="input" value={f[k] ?? ""} onChange={set(k)} {...props} />
      {errors[k] ? <p role="alert" className="mt-1 text-xs text-danger">{errors[k]}</p> : hint && <p className="mt-1 text-[11px] text-lavender">{hint}</p>}
    </div>
  );

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <fieldset>
        <legend className="label">Participation</legend>
        <div className="grid grid-cols-2 gap-2">
          {([["online", online, sankalp ? "Online (live Sankalp)" : "Online"], ["offline", offline, sankalp ? "In-person at Rishikesh" : "In-person / on-site"]] as const).map(([v, ok, l]) => (
            <button type="button" key={v} disabled={!ok} onClick={() => setMode(v)} aria-pressed={mode === v}
              className={`rounded-xl border px-3 py-3 text-sm transition disabled:opacity-40 ${mode === v ? "border-gold bg-gold/10 text-ivory" : "border-gold/15 text-lavender hover:border-gold/40"}`}>{l}</button>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        {input("name", "Full name", { autoComplete: "name", required: true })}
        {input("email", "Email", { type: "email", autoComplete: "email", required: true })}
        {input("phone", "Phone / WhatsApp", { type: "tel", autoComplete: "tel", required: true }, "With country code")}
        {input("country", "Country", { autoComplete: "country-name" })}
      </div>
      {sankalp && (
        <div className="grid gap-4 sm:grid-cols-2">
          {input("gotra", "Gotra", {}, "If unknown, Kashyap Gotra is traditionally used")}
          {input("preferredDate", "Preferred date", { type: "date", min: new Date().toISOString().slice(0, 10) }, "Or leave blank for Rajat Thakur to suggest a muhurat")}
          <div className="sm:col-span-2">
            <label htmlFor="sb-sankalpNames" className="label">Names for Sankalp</label>
            <textarea id="sb-sankalpNames" rows={2} className="input" value={f.sankalpNames ?? ""} onChange={set("sankalpNames")} placeholder="Your name and family members to be included" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="sb-intention" className="label">Prayer intention</label>
            <textarea id="sb-intention" rows={3} className="input" value={f.intention ?? ""} onChange={set("intention")} />
          </div>
        </div>
      )}
      {vastu && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="sb-propertyType" className="label">Property type</label>
            <select id="sb-propertyType" className="input" value={f.propertyType ?? ""} onChange={set("propertyType")}>
              <option value="">Select…</option>{["Home / Flat", "Villa / Bungalow", "Office", "Shop / Showroom", "Factory / Industrial", "Plot / Land"].map((o) => <option key={o}>{o}</option>)}
            </select>
          </div>
          {input("propertyCity", "City")}
          {input("propertySize", "Approx. size", {}, "e.g. 1,800 sq ft")}
          <div className="sm:col-span-3">{input("preferredDate", "Preferred date", { type: "date", min: new Date().toISOString().slice(0, 10) })}</div>
        </div>
      )}
      {!sankalp && !vastu && input("preferredDate", "Preferred date", { type: "date", min: new Date().toISOString().slice(0, 10) })}
      <div>
        <label htmlFor="sb-notes" className="label">Anything else Rajat Thakur should know?</label>
        <textarea id="sb-notes" rows={3} className="input" value={f.notes ?? ""} onChange={set("notes")} />
      </div>
      <label className="flex gap-3 text-xs text-lavender">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 accent-[#a95732]" />
        <span>I agree to the <Link href="/terms-and-conditions" className="text-gold underline">Terms</Link> and <Link href="/refund-policy" className="text-gold underline">Refund Policy</Link> (puja bookings cannot be cancelled once samagri is prepared).</span>
      </label>
      {errors.consent && <p role="alert" className="text-xs text-danger">{errors.consent}</p>}
      <MarketingOptIn value={optIn} onChange={setOptIn} />
      {msg && <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 p-3 text-sm text-danger">{msg}</p>}
      <button type="submit" disabled={busy} className="btn-gold w-full">{busy && <Loader2 className="h-4 w-4 animate-spin" />}Request Booking · from {price}</button>
      <p className="text-center text-[11px] text-lavender">No payment now — the team confirms muhurat and final dakshina first.</p>
    </form>
  );
}
