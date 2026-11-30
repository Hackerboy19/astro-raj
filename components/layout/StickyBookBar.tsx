"use client";
/** Sticky conversion bar: appears after the first screen; mobile = full-width bar, desktop = floating pill. */
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarCheck, MessageCircle } from "lucide-react";
import { Money } from "@/lib/prices-client";

export default function StickyBookBar({ whatsapp, fromInr }: { whatsapp: string; fromInr: number }) {
  const path = usePathname();
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > window.innerHeight * 0.8);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  if (/^\/(book-consultation|checkout|cart|account|admin)/.test(path) || /^\/courses\/./.test(path)) return null;
  return (
    <AnimatePresence>
      {show && (
        <motion.div initial={{ y: 100, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 100, opacity: 0 }} transition={{ type: "spring", stiffness: 260, damping: 30 }}
          className="fixed inset-x-0 bottom-0 z-40 border-t border-gold/25 bg-midnight/95 p-3 backdrop-blur-xl sm:inset-x-auto sm:bottom-6 sm:left-1/2 sm:-translate-x-1/2 sm:rounded-full sm:border sm:p-2 sm:pl-6 sm:shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8)]"
          style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }} role="region" aria-label="Book a consultation">
          <div className="flex items-center gap-3">
            <p className="hidden text-sm sm:block">Private consultation with Rajat Thakur · from <Money k="consult:audio-15-normal" inr={fromInr} showCompare={false} className="font-semibold text-gold-bright" /></p>
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp Rajat Thakur's team" className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-gold/30 text-gold sm:hidden"><MessageCircle className="h-5 w-5" /></a>
            <Link href="/book-consultation" className="btn-gold flex-1 py-3 sm:flex-none"><CalendarCheck className="h-4 w-4" />Book Consultation<span className="sm:hidden">· <Money k="consult:audio-15-normal" inr={fromInr} showCompare={false} /></span></Link>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
