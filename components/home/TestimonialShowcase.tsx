"use client";
/**
 * Testimonial carousel — existing testimonials from the original site only (no ratings added).
 * Swipe/drag on touch and desktop, arrow keys, pagination dots, tab list on desktop.
 * Auto-advances every 8 s, pauses on hover/focus, and never auto-advances under reduced motion.
 */
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Testimonial } from "@/lib/content";

export default function TestimonialShowcase({ items }: { items: Testimonial[] }) {
  const [[i, dir], setState] = useState<[number, number]>([0, 1]);
  const [paused, setPaused] = useState(false);
  const reduce = useReducedMotion();
  const go = useCallback((d: number) => setState(([x]) => [(x + d + items.length) % items.length, d]), [items.length]);
  const to = (n: number) => setState(([x]) => [n, n >= x ? 1 : -1]);

  useEffect(() => {
    if (reduce || paused) return;
    const t = window.setInterval(() => go(1), 8000);
    return () => window.clearInterval(t);
  }, [reduce, paused, go]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -60 || info.velocity.x < -400) go(1);
    else if (info.offset.x > 60 || info.velocity.x > 400) go(-1);
  };
  const t = items[i];
  const initial = (t.name.replace(/^Dr\.\s*/, "")[0] ?? "").toUpperCase();

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_320px]"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <div role="region" aria-roledescription="carousel" aria-label="Client experiences" tabIndex={0}
        onKeyDown={(e) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }}
        className="relative overflow-hidden rounded-[2rem] border border-line bg-card shadow-[var(--shadow-gold)] focus-visible:outline-2 focus-visible:outline-terracotta">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.svg key={`q${i}`} aria-hidden viewBox="0 0 34 26" className="pointer-events-none absolute right-8 top-8 h-20 w-20 text-gold-deep/20"
            initial={{ opacity: 0, scale: 0.6, rotate: -12 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
            <path fill="currentColor" d="M0 26V15Q0 6 5 2.5 9 0 14 0v5q-4 0-6 3t-2 7h7v11Zm20 0V15q0-9 5-12.5Q29 0 34 0v5q-4 0-6 3t-2 7h7v11Z" />
          </motion.svg>
        </AnimatePresence>
        <AnimatePresence mode="wait" initial={false} custom={dir}>
          <motion.figure key={i} custom={dir} aria-live="polite"
            drag={reduce ? false : "x"} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.18} onDragEnd={onDragEnd}
            initial={{ opacity: 0, x: reduce ? 0 : dir * 48 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: reduce ? 0 : dir * -48 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="min-h-[340px] cursor-grab touch-pan-y p-8 active:cursor-grabbing sm:p-12">
            <blockquote className="font-[family-name:var(--font-display)] text-2xl leading-snug sm:text-[2rem] sm:leading-[1.25]">“{t.quote}”</blockquote>
            <figcaption className="mt-8 flex items-center gap-4 border-t border-line pt-6">
              <span aria-hidden className="grid h-12 w-12 place-items-center rounded-full bg-sand font-[family-name:var(--font-display)] text-xl text-gold">{initial}</span>
              <span>
                <span className="block font-semibold">{t.name}</span>
                <span className="text-sm text-lavender">{[t.location, t.service].filter(Boolean).join(" • ")}{t.date ? ` — ${t.date}` : ""}</span>
              </span>
            </figcaption>
          </motion.figure>
        </AnimatePresence>
        <div className="flex items-center justify-between gap-4 px-8 pb-7 sm:px-12">
          <div className="flex items-center gap-2" role="group" aria-label="Choose testimonial">
            {items.map((x, n) => (
              <button key={x.name} type="button" onClick={() => to(n)} aria-label={`Show testimonial from ${x.name}`} aria-current={n === i}
                className="group grid h-10 min-w-6 place-items-center px-1">
                <span className={`block h-1.5 rounded-full transition-all duration-300 ${n === i ? "w-7 bg-terracotta" : "w-1.5 bg-line group-hover:bg-gold/50"}`} />
              </button>
            ))}
          </div>
          <div className="flex gap-2 lg:hidden">
            <button type="button" aria-label="Previous testimonial" onClick={() => go(-1)} className="grid h-11 w-11 place-items-center rounded-full border border-line text-ink transition hover:border-gold/50 active:scale-95"><ChevronLeft className="h-5 w-5" /></button>
            <button type="button" aria-label="Next testimonial" onClick={() => go(1)} className="grid h-11 w-11 place-items-center rounded-full border border-line text-ink transition hover:border-gold/50 active:scale-95"><ChevronRight className="h-5 w-5" /></button>
          </div>
        </div>
      </div>

      <div className="hidden flex-col justify-between gap-4 lg:flex">
        <ul className="space-y-2">
          {items.map((x, n) => (
            <li key={x.name}>
              <button type="button" onClick={() => to(n)} aria-current={n === i}
                className={`relative w-full overflow-hidden rounded-2xl border px-5 py-3.5 text-left transition-[border-color,background-color,transform] duration-300 ${n === i ? "translate-x-1 border-gold/40 bg-card shadow-sm" : "border-line hover:border-gold/30 hover:bg-card/60"}`}>
                {n === i && <motion.span layoutId="t-active" aria-hidden className="absolute inset-y-2 left-0 w-[3px] rounded-r bg-terracotta" />}
                <span className="block text-sm font-semibold text-ink">{x.name}</span>
                <span className="block truncate text-xs text-lavender">{x.service || x.location}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="flex gap-2">
          <button type="button" aria-label="Previous testimonial" onClick={() => go(-1)} className="grid h-11 w-11 place-items-center rounded-full border border-line text-ink transition hover:border-gold/50 active:scale-95"><ChevronLeft className="h-5 w-5" /></button>
          <button type="button" aria-label="Next testimonial" onClick={() => go(1)} className="grid h-11 w-11 place-items-center rounded-full border border-line text-ink transition hover:border-gold/50 active:scale-95"><ChevronRight className="h-5 w-5" /></button>
        </div>
      </div>
    </div>
  );
}
