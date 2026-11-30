"use client";
/** Interactive consultation selector: format × duration × urgency → live price + real available slots → booking engine. */
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CalendarDays, Clock, Loader2, MessageCircle, Phone, ShieldCheck, Video, Zap } from "lucide-react";
import { Money } from "@/lib/prices-client";
import { allowedDates } from "@/lib/scheduling";
import type { PricingTier } from "@/lib/content";

function Opt<T extends string | number>({ g, v, cur, set, children }: { g: string; v: T; cur: T; set: (v: T) => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={cur === v} onClick={() => set(v)}
      className={`relative flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold transition ${cur === v ? "text-midnight" : "text-lavender hover:text-ivory"}`}>
      {cur === v && <motion.span layoutId={`sel-${g}`} className="absolute inset-0 rounded-xl bg-gradient-to-r from-gold-bright to-gold" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
      <span className="relative flex items-center gap-2">{children}</span>
    </button>
  );
}

type Props = { tiers: PricingTier[]; whatsapp: string; note: string; features: Record<string, string[]> };

export default function ConsultationSelector({ tiers, whatsapp, note, features }: Props) {
  const [type, setType] = useState<"audio" | "video">("video");
  const [duration, setDuration] = useState<15 | 30>(30);
  const [urgency, setUrgency] = useState<"normal" | "urgent">("normal");
  const [slots, setSlots] = useState<{ date: string; times: string[] } | null>(null);
  const [loading, setLoading] = useState(false);
  const tier = tiers.find((t) => t.id === `${type}-${duration}-${urgency}`)!;
  const istUser = typeof window === "undefined" || new Date().getTimezoneOffset() === -330;

  useEffect(() => {
    let cancel = false;
    (async () => {
      setLoading(true);
      for (const d of allowedDates(urgency)) {
        try {
          const r = await fetch(`/api/slots?date=${d}&urgency=${urgency}`);
          const j = await r.json();
          if (j.slots?.length) { if (!cancel) setSlots({ date: d, times: j.slots.slice(0, 6) }); break; }
        } catch { break; }
      }
      if (!cancel) setLoading(false);
    })();
    return () => { cancel = true; };
  }, [urgency]);

  const fmtTime = (t: string) => new Date(`2000-01-01T${t}:00`).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
  const local = (d: string, t: string) => new Date(`${d}T${t}:00+05:30`).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const href = (time?: string) => `/book-consultation?service=personal-consultation&mode=online&type=${type}&duration=${duration}&urgency=${urgency}${time && slots ? `&date=${slots.date}&time=${time}` : ""}`;
  const feats = useMemo(() => features[`${type}-${duration}`] ?? [], [features, type, duration]);

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="card-cosmic p-6 sm:p-8">
        <p className="label">1 · Consultation format</p>
        <div className="flex gap-1 rounded-2xl border border-gold/20 bg-midnight/60 p-1"><Opt g="type" v="audio" cur={type} set={setType}><Phone className="h-4 w-4" />Audio call</Opt><Opt g="type" v="video" cur={type} set={setType}><Video className="h-4 w-4" />HD video</Opt></div>
        <p className="label mt-6">2 · Duration</p>
        <div className="flex gap-1 rounded-2xl border border-gold/20 bg-midnight/60 p-1"><Opt g="dur" v={15} cur={duration} set={setDuration}><Clock className="h-4 w-4" />15 minutes</Opt><Opt g="dur" v={30} cur={duration} set={setDuration}><Clock className="h-4 w-4" />30 minutes</Opt></div>
        <p className="label mt-6">3 · Scheduling</p>
        <div className="flex gap-1 rounded-2xl border border-gold/20 bg-midnight/60 p-1"><Opt g="urg" v="normal" cur={urgency} set={setUrgency}><CalendarDays className="h-4 w-4" />Standard · 7–15 days</Opt><Opt g="urg" v="urgent" cur={urgency} set={setUrgency}><Zap className="h-4 w-4" />Urgent · 24 h</Opt></div>
        <AnimatePresence mode="wait">
          <motion.ul key={type + duration} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-6 grid gap-2 sm:grid-cols-2">
            {feats.map((f) => <li key={f} className="flex gap-2 text-sm text-lavender"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold" />{f}</li>)}
          </motion.ul>
        </AnimatePresence>
      </div>

      <div className="card-cosmic flex flex-col p-6 sm:p-8 ring-1 ring-gold/30">
        <p className="eyebrow">Your consultation</p>
        <p className="mt-3 font-[family-name:var(--font-display)] text-2xl">{type === "audio" ? "Audio call" : "HD video call"} · {duration} min · {urgency === "urgent" ? "Urgent" : "Standard"}</p>
        <AnimatePresence mode="wait">
          <motion.div key={tier.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }} className="mt-3">
            <Money k={`consult:${tier.id}`} inr={tier.price} compare={tier.originalPrice} className="font-[family-name:var(--font-display)] text-5xl text-gold-bright" />
            <p className="mt-1 text-xs text-lavender">{tier.turnaroundDays} · conducted personally by Rajat Thakur</p>
          </motion.div>
        </AnimatePresence>
        <div className="mt-6 flex-1">
          <p className="label">Next available slots (IST)</p>
          {loading ? <p className="flex items-center gap-2 text-sm text-lavender"><Loader2 className="h-4 w-4 animate-spin" />Checking Rajat Thakur&apos;s calendar…</p>
            : slots ? (
              <>
                <p className="mb-2 text-xs text-lavender">{new Date(slots.date + "T12:00:00+05:30").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</p>
                <div className="grid grid-cols-3 gap-2">{slots.times.map((t) => (
                  <Link key={t} href={href(t)} className="rounded-xl border border-gold/25 py-2 text-center text-sm transition hover:border-gold hover:bg-gold/10">
                    {fmtTime(t)}{!istUser && <span className="block text-[10px] text-lavender">{local(slots.date, t)} local</span>}
                  </Link>))}</div>
              </>
            ) : <p className="text-sm text-lavender">Slots open daily, 9 AM – 8 PM IST. Choose your time in the next step.</p>}
        </div>
        <Link href={href()} className="btn-gold mt-6 w-full py-3.5">Continue to booking <ArrowRight className="h-4 w-4" /></Link>
        <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center justify-center gap-2 text-sm text-gold hover:underline"><MessageCircle className="h-4 w-4" />Need help choosing? WhatsApp Rajat Thakur&apos;s team</a>
        <p className="mt-4 text-center text-[11px] text-lavender">{note}</p>
      </div>
    </div>
  );
}
