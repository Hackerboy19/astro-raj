"use client";
/** Featured testimonial carousel (existing verified testimonials only). Auto-advances; pauses on hover/focus; no autoplay with reduced motion. */
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BadgeCheck, ChevronLeft, ChevronRight } from "lucide-react";
import type { Testimonial } from "@/lib/content";

export default function TestimonialShowcase({ items }: { items: Testimonial[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce || paused) return;
    const t = window.setInterval(() => setI((x) => (x + 1) % items.length), 7000);
    return () => window.clearInterval(t);
  }, [reduce, paused, items.length]);
  const t = items[i];
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_320px]" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <figure className="relative min-h-[340px] overflow-hidden rounded-[2rem] border border-gold-deep/30 bg-ivory p-8 text-ink sm:p-12" aria-live="polite">
        <svg aria-hidden className="absolute right-8 top-8 h-20 w-20 text-gold-deep/15" viewBox="0 0 34 26"><path fill="currentColor" d="M0 26V15Q0 6 5 2.5 9 0 14 0v5q-4 0-6 3t-2 7h7v11Zm20 0V15q0-9 5-12.5Q29 0 34 0v5q-4 0-6 3t-2 7h7v11Z" /></svg>
        <AnimatePresence mode="wait">
          <motion.div key={i} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
            <blockquote className="font-[family-name:var(--font-display)] text-2xl leading-snug sm:text-[2rem] sm:leading-[1.25]">“{t.quote}”</blockquote>
            <figcaption className="mt-8 flex items-center gap-4 border-t border-ink/10 pt-6">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-midnight font-[family-name:var(--font-display)] text-xl text-gold">{t.name.replace(/^Dr\.\s*/, "")[0]}</span>
              <span><span className="flex items-center gap-1.5 font-semibold">{t.name}<BadgeCheck aria-label="Verified consultation" className="h-4 w-4 text-[#2f8f62]" /></span><span className="text-sm text-ink/60">{[t.location, t.service].filter(Boolean).join(" • ")}{t.date ? ` — ${t.date}` : ""}</span></span>
            </figcaption>
          </motion.div>
        </AnimatePresence>
      </figure>
      <div className="flex flex-col justify-between gap-4">
        <ul className="space-y-2" role="tablist" aria-label="Testimonials">
          {items.map((x, n) => (
            <li key={x.name}><button role="tab" aria-selected={n === i} onClick={() => setI(n)} className={`w-full rounded-2xl border px-5 py-3.5 text-left transition ${n === i ? "border-gold-deep/50 bg-white/70 shadow-sm" : "border-ink/10 hover:border-gold-deep/30"}`}>
              <span className="block text-sm font-semibold text-ink">{x.name}</span><span className="block truncate text-xs text-ink/60">{x.service || x.location}</span></button></li>
          ))}
        </ul>
        <div className="flex gap-2">
          <button aria-label="Previous testimonial" onClick={() => setI((x) => (x - 1 + items.length) % items.length)} className="grid h-11 w-11 place-items-center rounded-full border border-ink/20 text-ink hover:bg-ink/5"><ChevronLeft className="h-5 w-5" /></button>
          <button aria-label="Next testimonial" onClick={() => setI((x) => (x + 1) % items.length)} className="grid h-11 w-11 place-items-center rounded-full border border-ink/20 text-ink hover:bg-ink/5"><ChevronRight className="h-5 w-5" /></button>
        </div>
      </div>
    </div>
  );
}
