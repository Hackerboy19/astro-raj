"use client";
import MarketingOptIn, { useOptIn } from "@/components/ui/MarketingOptIn";
import { useEffect, useMemo, useRef, useState } from "react";
import { usePrices } from "@/lib/prices-client";
import { formatMoney } from "@/lib/currency";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Building2, CalendarDays, Check, Clock, Loader2, MessageCircle, Phone, ShieldCheck, Video, Zap } from "lucide-react";
import PlaceSearch, { type Place } from "@/components/kundli/PlaceSearch";
import type { PricingTier } from "@/lib/content";
import { allowedDates, localTimeLabel } from "@/lib/scheduling";
import { inr, discountPct } from "@/lib/format";
import { payWithRazorpay, verifyPayment } from "@/lib/razorpay-client";

type Svc = { slug: string; title: string; categoryId: string; consult: boolean };
type Props = { services: Svc[]; pricing: PricingTier[]; whatsapp: string; phone: string };

const STEP_LABELS = ["Consultation", "Format", "Schedule", "Birth details", "Your details", "Review"];

export default function BookingEngine({ services, pricing, whatsapp, phone }: Props) {
  const sp = useSearchParams();
  const consultServices = services.filter((s) => s.consult);
  const initialSlug = sp.get("service") && services.some((s) => s.slug === sp.get("service")) ? sp.get("service")! : "personal-consultation";
  const initialSvc = services.find((s) => s.slug === initialSlug)!;

  const presetTime = useRef(sp.get("time"));
  const [step, setStep] = useState(sp.get("date") && sp.get("time") ? 2 : 0);
  const [dir, setDir] = useState(1);
  const [serviceSlug, setServiceSlug] = useState(initialSlug);
  const [mode, setMode] = useState<"online" | "offline">(sp.get("mode") === "offline" || !initialSvc?.consult ? "offline" : "online");
  const [callType, setCallType] = useState<"audio" | "video">(sp.get("type") === "video" ? "video" : "audio");
  const [duration, setDuration] = useState<15 | 30>(sp.get("duration") === "30" ? 30 : 15);
  const [urgency, setUrgency] = useState<"normal" | "urgent">(sp.get("urgency") === "urgent" ? "urgent" : "normal");
  const [slotDate, setSlotDate] = useState(sp.get("date") ?? "");
  const [slotTime, setSlotTime] = useState("");
  const [slots, setSlots] = useState<string[] | null>(null);
  const [birthDate, setBirthDate] = useState("");
  const [birthTime, setBirthTime] = useState("");
  const [unsure, setUnsure] = useState(false);
  const [place, setPlace] = useState<Place | null>(null);
  const [query, setQuery] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNo, setPhoneNo] = useState("");
  const [country, setCountry] = useState("India");
  const [consent, setConsent] = useState(false);
  const [optIn, setOptIn] = useOptIn();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [done, setDone] = useState<{ id: string; paid: boolean; amount: number; currency?: string } | null>(null);
  const [pendingPay, setPendingPay] = useState<{ id: string; payment: { keyId: string; orderId: string; amount: number; currency: string } } | null>(null);
  const userTz = typeof window !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "Asia/Kolkata";
  // IST has no DST, so a fixed −330 min offset identifies Indian visitors regardless of tz alias (Asia/Calcutta vs Asia/Kolkata).
  const istUser = typeof window === "undefined" || new Date().getTimezoneOffset() === -330;

  // Birth details saved from the Kundli tool (stays on this device). sessionStorage only exists after
  // hydration, so this one-time read has to happen in an effect.
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem("astroraj_birth") || "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read from browser storage after mount
      if (saved) { setBirthDate(saved.date ?? ""); setBirthTime(saved.time ?? ""); setPlace(saved.place ?? null); }
    } catch { /* ignore */ }
  }, []);

  const service = services.find((s) => s.slug === serviceSlug)!;
  const { get: priceOf, currency } = usePrices();
  const show = (t: PricingTier | undefined) => { const p = t ? priceOf(`consult:${t.id}`, t.price, t.originalPrice) : null; return p ? { text: formatMoney(p.amount, p.currency), compare: p.compareAt ? formatMoney(p.compareAt, p.currency) : null, amount: p.amount, compareAt: p.compareAt } : null; };
  const tier = useMemo(() => pricing.find((t) => t.id === `${callType}-${duration}-${urgency}`), [pricing, callType, duration, urgency]);
  const rule = mode === "offline" ? "offline" : urgency;
  const dates = useMemo(() => allowedDates(rule), [rule]);
  const steps = mode === "offline" ? [0, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5];
  const idx = steps.indexOf(step);

  // Changing the scheduling rule clears the chosen slot; changing the date clears loaded slots (adjusted during render)
  const [lastRule, setLastRule] = useState(rule);
  if (lastRule !== rule) { setLastRule(rule); setSlotDate(""); setSlotTime(""); }
  const slotKey = slotDate ? `${slotDate}|${rule}` : "";
  const [lastSlotKey, setLastSlotKey] = useState(slotKey);
  if (lastSlotKey !== slotKey) { setLastSlotKey(slotKey); setSlots(null); setSlotTime(""); }
  useEffect(() => {
    if (!slotDate) return;
    let cancelled = false;
    fetch(`/api/slots?date=${slotDate}&urgency=${rule}`).then((r) => r.json()).then((d) => { if (cancelled) return; setSlots(d.slots ?? []); if (presetTime.current && (d.slots ?? []).includes(presetTime.current)) setSlotTime(presetTime.current); presetTime.current = null; }).catch(() => !cancelled && setSlots([]));
    return () => { cancelled = true; };
  }, [slotDate, rule]);

  const validate = (s: number) => {
    const e: Record<string, string> = {};
    if (s === 2) { if (!slotDate) e.slotDate = "Choose a date"; if (!slotTime) e.slotTime = "Choose a time slot"; }
    if (s === 3) {
      if (!birthDate) e.birthDate = "Enter your date of birth";
      if (!unsure && !birthTime) e.birthTime = "Enter your birth time or tick ‘not sure’";
      if (!place) e.birthPlace = "Select your place of birth from the list";
      if (query.trim().length < 10) e.query = "Please describe your question in a few words";
    }
    if (s === 4) {
      if (name.trim().length < 2) e.name = "Enter your full name";
      if (!/^\S+@\S+\.\S+$/.test(email)) e.email = "Enter a valid email";
      if (!/^\+?[0-9 ()-]{7,20}$/.test(phoneNo)) e.phone = "Enter a valid phone with country code";
      if (!consent) e.consent = "Please accept to continue";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const go = (delta: 1 | -1) => {
    if (delta === 1 && !validate(step)) return;
    setDir(delta); setFormError("");
    setStep(steps[Math.min(Math.max(idx + delta, 0), steps.length - 1)]);
    document.getElementById("booking-top")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  async function startPayment(id: string, payment: { keyId: string; orderId: string; amount: number; currency: string }) {
    setPendingPay({ id, payment });
    const r = await payWithRazorpay({ ...payment, description: `${service.title} — ${callType} ${duration} min`, prefill: { name, email, contact: phoneNo } });
    await verifyPayment("consultation", id, r);
    setPendingPay(null);
    setDone({ id, paid: true, amount: payment.amount / 100, currency: payment.currency });
  }

  async function submit() {
    setBusy(true); setFormError("");
    try {
      const res = await fetch("/api/bookings", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceSlug, currency, mode, callType: mode === "online" ? callType : undefined, duration: mode === "online" ? duration : undefined,
          urgency: mode === "online" ? urgency : undefined, slotDate, slotTime, userTimezone: userTz, birthDate, birthTime, birthTimeUnsure: unsure,
          birthPlace: place && { label: place.label, latitude: place.latitude, longitude: place.longitude, timezone: place.timezone },
          query, name, email, phone: phoneNo, country, consent, ...optIn,
        }),
      });
      const data = await res.json();
      if (!res.ok) { setFormError(data.error || "Something went wrong"); if (data.fields) setErrors(data.fields); return; }
      if (data.payment) await startPayment(data.id, data.payment);
      else setDone({ id: data.id, paid: false, amount: data.amount, currency: data.currency ?? "INR" });
    } catch (e) {
      setFormError((e as Error).message);
    } finally { setBusy(false); }
  }

  if (done) return <Confirmation done={done} service={service.title} mode={mode} slotDate={slotDate} slotTime={slotTime} userTz={userTz} istUser={istUser} whatsapp={whatsapp} name={name} />;

  return (
    <div id="booking-top" className="grid gap-8 lg:grid-cols-[1fr_340px]">
      <div className="card-cosmic overflow-hidden">
        {/* progress */}
        <ol className="flex border-b border-gold/10" aria-label="Booking progress">
          {steps.map((s, i) => (
            <li key={s} className="flex-1">
              <div className="h-1 bg-line"><div className="h-full origin-left bg-terracotta transition-transform duration-500 ease-[var(--ease-cosmic)]" style={{ transform: `scaleX(${i <= idx ? 1 : 0})`, transitionDelay: i === idx ? "120ms" : "0ms" }} /></div>
              <p className={`hidden px-2 py-3 text-center text-[11px] uppercase tracking-[0.14em] sm:block ${i === idx ? "text-gold" : i < idx ? "text-ivory" : "text-lavender"}`} aria-current={i === idx ? "step" : undefined}>{STEP_LABELS[s]}</p>
            </li>
          ))}
        </ol>
        <p className="px-6 pt-4 text-xs text-lavender sm:hidden">Step {idx + 1} of {steps.length} · <span className="text-gold">{STEP_LABELS[step]}</span></p>

        <div className="relative min-h-[460px] overflow-hidden p-6 sm:p-9">
          <AnimatePresence mode="wait" custom={dir} initial={false}>
            <motion.div key={step} custom={dir}
              initial={{ opacity: 0, x: dir * 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -40 }}
              transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}>
              {step === 0 && (
                <div className="space-y-7">
                  <h2 className="display-md">Which guidance are you seeking?</h2>
                  <Field error={errors.service} id="service" label="Service">
                    <select id="service" className="input" value={serviceSlug} onChange={(e) => { setServiceSlug(e.target.value); const s = services.find((x) => x.slug === e.target.value); if (s && !s.consult) setMode("offline"); }}>
                      {consultServices.map((s) => <option key={s.slug} value={s.slug}>{s.title}</option>)}
                      {!service.consult && <option value={service.slug}>{service.title}</option>}
                    </select>
                  </Field>
                  <fieldset>
                    <legend className="label">How would you like to meet?</legend>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {([["online", "Online consultation", "Audio or HD video call from anywhere in the world", Video], ["offline", "In-person / On-site", "Visit Rajat Thakur’s office in Rishikesh or request an on-site visit", Building2]] as const).map(([val, title, desc, Icon]) => (
                        <label key={val} className={`relative flex cursor-pointer gap-4 rounded-2xl border p-5 transition ${mode === val ? "border-gold bg-gold/10" : "border-gold/15 hover:border-gold/40"} ${val === "online" && !service.consult ? "pointer-events-none opacity-40" : ""}`}>
                          <input type="radio" name="mode" value={val} checked={mode === val} onChange={() => setMode(val)} className="sr-only" disabled={val === "online" && !service.consult} />
                          <Icon className="h-6 w-6 shrink-0 text-gold" />
                          <span><span className="block font-semibold">{title}</span><span className="mt-1 block text-sm text-lavender">{desc}</span></span>
                          {mode === val && <Check className="absolute right-4 top-4 h-4 w-4 text-gold" />}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  {mode === "offline" && <p className="rounded-xl border border-gold/20 bg-midnight/40 p-4 text-sm text-lavender">In-person sessions are confirmed personally by the Rishikesh team, who will share the final dakshina and directions on WhatsApp after you submit your request.</p>}
                </div>
              )}

              {step === 1 && (
                <div className="space-y-8">
                  <h2 className="display-md">Choose your consultation format</h2>
                  <fieldset>
                    <legend className="label">Call type</legend>
                    <div className="grid grid-cols-2 gap-3">
                      {([["audio", "Audio call", Phone], ["video", "HD video call", Video]] as const).map(([v, l, Icon]) => (
                        <button type="button" key={v} onClick={() => setCallType(v)} aria-pressed={callType === v}
                          className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${callType === v ? "border-gold bg-gold/10" : "border-gold/15 hover:border-gold/40"}`}>
                          <Icon className="h-5 w-5 text-gold" /><span className="font-semibold">{l}</span>
                        </button>
                      ))}
                    </div>
                  </fieldset>
                  <fieldset>
                    <legend className="label">Duration</legend>
                    <div className="grid grid-cols-2 gap-3">
                      {([15, 30] as const).map((d) => (
                        <button type="button" key={d} onClick={() => setDuration(d)} aria-pressed={duration === d}
                          className={`rounded-2xl border p-4 text-left transition ${duration === d ? "border-gold bg-gold/10" : "border-gold/15 hover:border-gold/40"}`}>
                          <span className="flex items-center gap-2 font-semibold"><Clock className="h-4 w-4 text-gold" />{d} minutes</span>
                          <span className="mt-1 block text-xs text-lavender">{d === 15 ? "Specific, single-question clarity" : "Deeper multi-area analysis"}</span>
                        </button>
                      ))}
                    </div>
                  </fieldset>
                  <fieldset>
                    <legend className="label">Scheduling</legend>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {(["normal", "urgent"] as const).map((u) => {
                        const t = pricing.find((x) => x.id === `${callType}-${duration}-${u}`)!;
                        return (
                          <button type="button" key={u} onClick={() => setUrgency(u)} aria-pressed={urgency === u}
                            className={`rounded-2xl border p-4 text-left transition ${urgency === u ? "border-gold bg-gold/10" : "border-gold/15 hover:border-gold/40"}`}>
                            <span className="flex items-center justify-between">
                              <span className="flex items-center gap-2 font-semibold">{u === "urgent" ? <Zap className="h-4 w-4 text-gold" /> : <CalendarDays className="h-4 w-4 text-gold" />}{u === "urgent" ? "Urgent" : "Normal"}</span>
                              <span className="font-[family-name:var(--font-display)] text-xl text-gold-bright">{show(t)?.text}</span>
                            </span>
                            <span className="mt-1 block text-xs text-lavender">{t.turnaroundDays} {u === "normal" ? "(regular calendar queue)" : "(priority)"}</span>
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-7">
                  <h2 className="display-md">Select your preferred slot</h2>
                  <p className="text-sm text-lavender">Consultation timings are 9:00 AM – 8:00 PM IST, every day. {mode === "online" && urgency === "normal" ? "Normal consultations are scheduled within 7–15 days." : mode === "online" ? "Urgent consultations are held within 24 hours." : "Choose a preferred day; the team will confirm."}</p>
                  <Field error={errors.slotDate} id="slotDate" label="Date">
                    <div className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:thin]" role="radiogroup" aria-label="Available dates">
                      {dates.map((d) => {
                        const dt = new Date(d + "T12:00:00+05:30");
                        return (
                          <button type="button" role="radio" aria-checked={slotDate === d} key={d} onClick={() => setSlotDate(d)}
                            className={`flex w-[74px] shrink-0 flex-col items-center rounded-2xl border px-2 py-3 transition ${slotDate === d ? "border-gold bg-gold text-midnight" : "border-gold/15 hover:border-gold/50"}`}>
                            <span className="text-[11px] uppercase tracking-wider opacity-80">{dt.toLocaleDateString("en-IN", { weekday: "short", timeZone: "Asia/Kolkata" })}</span>
                            <span className="font-[family-name:var(--font-display)] text-2xl leading-none">{dt.toLocaleDateString("en-IN", { day: "numeric", timeZone: "Asia/Kolkata" })}</span>
                            <span className="text-[11px] opacity-80">{dt.toLocaleDateString("en-IN", { month: "short", timeZone: "Asia/Kolkata" })}</span>
                          </button>
                        );
                      })}
                    </div>
                  </Field>
                  {slotDate && (
                    <Field error={errors.slotTime} id="slotTime" label="Time (IST)" hint={!istUser && slotTime ? `That is ${localTimeLabel(slotDate, slotTime, userTz)} your time (${userTz}).` : undefined}>
                      {slots === null ? <p className="flex items-center gap-2 text-sm text-lavender"><Loader2 className="h-4 w-4 animate-spin" />Checking availability…</p>
                        : slots.length === 0 ? <p className="text-sm text-lavender">No slots left on this date — please choose another day.</p>
                        : (
                          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5" role="radiogroup" aria-label="Available times">
                            {slots.map((t) => (
                              <button type="button" role="radio" aria-checked={slotTime === t} key={t} onClick={() => setSlotTime(t)}
                                className={`rounded-xl border py-2.5 text-sm transition ${slotTime === t ? "border-gold bg-gold text-midnight" : "border-gold/15 hover:border-gold/50"}`}>
                                {new Date(`2000-01-01T${t}:00`).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}
                              </button>
                            ))}
                          </div>
                        )}
                    </Field>
                  )}
                </div>
              )}

              {step === 3 && (
                <div className="space-y-6">
                  <h2 className="display-md">Your birth particulars</h2>
                  <p className="text-sm text-lavender">Rajat Thakur prepares your Janma Kundli, Navamsha and current Mahadasha before the session. These details are kept confidential and visible only to Rajat Thakur’s team.</p>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field error={errors.birthDate} id="birthDate" label="Date of birth"><input id="birthDate" type="date" className="input" max={new Date().toISOString().slice(0, 10)} min="1900-01-01" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} /></Field>
                    <Field error={errors.birthTime} id="birthTime" label="Time of birth">
                      <input id="birthTime" type="time" className="input" value={birthTime} disabled={unsure} onChange={(e) => setBirthTime(e.target.value)} />
                      <label className="mt-2 flex items-center gap-2 text-xs text-lavender"><input type="checkbox" checked={unsure} onChange={(e) => setUnsure(e.target.checked)} className="accent-[#a95732]" />I&apos;m not sure of my exact birth time</label>
                    </Field>
                  </div>
                  <Field error={errors.birthPlace} id="birthPlace" label="Place of birth"><PlaceSearch id="birthPlace" value={place} onChange={setPlace} /></Field>
                  <Field error={errors.query} id="query" label="Your main questions" hint="Career, marriage, health, business — share what matters most so Rajat Thakur can prepare.">
                    <textarea id="query" rows={4} className="input resize-y" value={query} onChange={(e) => setQuery(e.target.value)} maxLength={2000} />
                  </Field>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-6">
                  <h2 className="display-md">Your contact details</h2>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field error={errors.name} id="name" label="Full name"><input id="name" className="input" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></Field>
                    <Field error={errors.email} id="email" label="Email"><input id="email" type="email" className="input" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
                    <Field error={errors.phone} id="phone" label="Phone / WhatsApp" hint="Include country code, e.g. +91 98765 43210"><input id="phone" type="tel" className="input" autoComplete="tel" value={phoneNo} onChange={(e) => setPhoneNo(e.target.value)} /></Field>
                    <Field error={errors.country} id="country" label="Country of residence"><input id="country" className="input" autoComplete="country-name" value={country} onChange={(e) => setCountry(e.target.value)} /></Field>
                  </div>
                  <Field error={errors.consent} id="consent" label="Consent">
                    <label className="flex gap-3 text-sm text-lavender">
                      <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 accent-[#a95732]" />
                      <span>I agree to the <Link href="/terms-and-conditions" className="text-gold underline">Terms</Link>, <Link href="/refund-policy" className="text-gold underline">Refund & Cancellation Policy</Link> and <Link href="/privacy-policy" className="text-gold underline">Privacy Policy</Link>, and understand astrology offers spiritual guidance, not medical, legal or financial advice.</span>
                    </label>
                  </Field>
                  <MarketingOptIn value={optIn} onChange={setOptIn} />
                </div>
              )}

              {step === 5 && (
                <div className="space-y-6">
                  <h2 className="display-md">Review & confirm</h2>
                  <dl className="divide-y divide-gold/10 rounded-2xl border border-gold/15">
                    {[
                      ["Service", service.title],
                      ["Format", mode === "offline" ? "In-person / on-site" : `${callType === "audio" ? "Audio call" : "HD video call"} · ${duration} minutes · ${urgency === "urgent" ? "Urgent (within 24 hours)" : "Normal (7–15 days)"}`],
                      ["Preferred slot", `${new Date(slotDate + "T12:00:00+05:30").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })} · ${slotTime} IST${!istUser ? ` (${localTimeLabel(slotDate, slotTime, userTz)} your time)` : ""}`],
                      ["Birth details", `${birthDate} · ${unsure ? "time uncertain" : birthTime} · ${place?.label ?? ""}`],
                      ["Contact", `${name} · ${email} · ${phoneNo}`],
                    ].map(([k, v]) => (
                      <div key={k} className="grid gap-1 px-5 py-3.5 sm:grid-cols-[150px_1fr]"><dt className="text-xs uppercase tracking-[0.14em] text-lavender">{k}</dt><dd className="text-sm">{v}</dd></div>
                    ))}
                  </dl>
                  {formError && <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 p-4 text-sm text-danger">{formError}</p>}
                  {pendingPay && (
                    <button type="button" onClick={() => startPayment(pendingPay.id, pendingPay.payment).catch((e) => setFormError((e as Error).message))} className="btn-ghost w-full">Retry payment for {pendingPay.id}</button>
                  )}
                  <p className="flex items-center gap-2 text-xs text-lavender"><ShieldCheck className="h-4 w-4 text-gold" />Payments are processed securely by Razorpay — UPI, cards, net banking & wallets.</p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-gold/10 p-5 sm:px-9">
          <button type="button" onClick={() => go(-1)} disabled={idx === 0 || busy} className="btn-ghost px-5 disabled:invisible"><ArrowLeft className="h-4 w-4" />Back</button>
          {step !== 5 ? (
            <button type="button" onClick={() => go(1)} className="btn-gold px-7">Continue<ArrowRight className="h-4 w-4" /></button>
          ) : (
            <button type="button" onClick={submit} disabled={busy} className="btn-gold px-7">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
              {mode === "offline" ? "Submit Request" : tier ? `Confirm & Pay ${show(tier)?.text}` : "Confirm"}
            </button>
          )}
        </div>
      </div>

      {/* Summary rail */}
      <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
        <div className="card-cosmic p-6">
          <p className="eyebrow">Your consultation</p>
          <p className="mt-3 font-[family-name:var(--font-display)] text-2xl leading-snug">{service.title}</p>
          {mode === "online" && tier ? (
            <>
              <p className="mt-2 text-sm text-lavender">{callType === "audio" ? "Audio" : "Video"} · {duration} min · {urgency}</p>
              <div className="mt-5 flex items-baseline gap-2">
                <span className="font-[family-name:var(--font-display)] text-4xl text-gold-bright">{show(tier)?.text}</span>
                {show(tier)?.compare && <s className="text-sm text-lavender">{show(tier)?.compare}</s>}
                {discountPct(show(tier)!.amount, show(tier)!.compareAt ?? undefined) > 0 && <span className="text-xs text-success">{discountPct(show(tier)!.amount, show(tier)!.compareAt ?? undefined)}% off</span>}
              </div>
              <p className="mt-1 text-xs text-lavender">{tier.turnaroundDays}</p>
            </>
          ) : <p className="mt-2 text-sm text-lavender">In-person session — dakshina confirmed by the team.</p>}
          {slotDate && slotTime && <p className="mt-4 rounded-xl bg-midnight/50 p-3 text-sm"><CalendarDays className="mr-1.5 inline h-4 w-4 text-gold" />{slotDate} · {slotTime} IST</p>}
        </div>
        <div className="rounded-2xl border border-gold/15 p-5 text-sm text-lavender">
          <p className="font-semibold text-ivory">Prefer to talk first?</p>
          <p className="mt-1">Our team replies on WhatsApp, 9 AM – 8 PM IST.</p>
          <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 text-gold hover:underline"><MessageCircle className="h-4 w-4" />WhatsApp {phone}</a>
        </div>
      </aside>
    </div>
  );
}

function Field({ id, label, children, hint, error }: { id: string; label: string; children: React.ReactNode; hint?: string; error?: string }) {
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      {children}
      {hint && !error && <p className="mt-1.5 text-[11px] text-lavender">{hint}</p>}
      {error && <p role="alert" className="mt-1.5 text-xs text-danger">{error}</p>}
    </div>
  );
}

function Confirmation({ done, service, mode, slotDate, slotTime, userTz, istUser, whatsapp, name }: { done: { id: string; paid: boolean; amount: number; currency?: string }; service: string; mode: string; slotDate: string; slotTime: string; userTz: string; istUser: boolean; whatsapp: string; name: string }) {
  const wa = `${whatsapp.split("?")[0]}?text=${encodeURIComponent(`Hari Om Guruji! My booking ID is ${done.id} (${service}, ${slotDate} ${slotTime} IST).`)}`;
  return (
    <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="card-cosmic mx-auto max-w-2xl p-8 text-center sm:p-12" role="status" aria-live="polite">
      <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2, type: "spring", stiffness: 200, damping: 14 }}
        className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-gold text-midnight shadow-[var(--shadow-glow)]"><Check className="h-9 w-9" /></motion.div>
      <p className="eyebrow mt-8">{done.paid ? "Payment received" : "Request received"}</p>
      <h2 className="display-md mt-3">Hari Om, {name.split(" ")[0]}. {done.paid ? "Your consultation is confirmed." : "We have your booking request."}</h2>
      <p className="mt-4 text-lavender">Booking ID <strong className="text-gold-bright">{done.id}</strong> · {service}</p>
      <p className="mt-1 text-lavender">{slotDate} · {slotTime} IST{!istUser ? ` (${localTimeLabel(slotDate, slotTime, userTz)} your time)` : ""}</p>
      {done.paid && <p className="mt-1 text-lavender">Amount paid: {formatMoney(done.amount, done.currency ?? "INR")}</p>}
      <p className="mx-auto mt-6 max-w-lg text-sm text-lavender">
        {done.paid
          ? "Rajat Thakur will study your Janma Kundli before the session and connect with you at the appointed time. A confirmation has been sent to your email."
          : mode === "offline"
            ? "The Rishikesh team will confirm your in-person slot, dakshina and directions on WhatsApp."
            : "Our team will confirm your slot and share secure payment details on WhatsApp shortly."}
        {" "}Reschedule requests are accepted up to 24 hours before your slot.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-gold"><MessageCircle className="h-4 w-4" />Share booking ID on WhatsApp</a>
        <Link href="/" className="btn-ghost">Back to Home</Link>
      </div>
    </motion.div>
  );
}
