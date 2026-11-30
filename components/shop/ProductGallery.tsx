"use client";
import Image from "next/image";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

export default function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  return (
    <div className="space-y-3">
      <div
        className="relative aspect-square overflow-hidden rounded-[var(--radius-card)] border border-gold/20 bg-midnight"
        onPointerMove={(e) => { if (e.pointerType !== "mouse") return; const r = e.currentTarget.getBoundingClientRect(); setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }); }}
        onPointerLeave={() => setZoom(null)}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} className="absolute inset-0">
            <Image src={images[i]} alt={`${name} — photo ${i + 1} of ${images.length}`} fill priority={i === 0} sizes="(min-width:1024px) 50vw, 100vw"
              className="object-cover transition-transform duration-300" style={zoom ? { transform: "scale(1.8)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined} />
          </motion.div>
        </AnimatePresence>
      </div>
      {images.length > 1 && (
        <div className="grid grid-cols-5 gap-2" role="tablist" aria-label="Product photos">
          {images.map((src, n) => (
            <button key={src} role="tab" aria-selected={n === i} aria-label={`Show photo ${n + 1}`} onClick={() => setI(n)}
              className={`relative aspect-square overflow-hidden rounded-xl border transition ${n === i ? "border-gold" : "border-gold/15 opacity-70 hover:opacity-100"}`}>
              <Image src={src} alt="" fill sizes="100px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
