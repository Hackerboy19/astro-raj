"use client";
/** Subtle canvas starfield: twinkling + slow drift. Pauses off-screen / in background tabs; static for reduced motion. */
import { useEffect, useRef } from "react";

type Star = { x: number; y: number; r: number; a: number; s: number; tw: number; gold: boolean };

export default function Starfield({ density = 0.00018, className = "" }: { density?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let stars: Star[] = [];
    let raf = 0, visible = true, w = 0, h = 0;

    const build = () => {
      const rect = canvas.getBoundingClientRect();
      w = rect.width; h = rect.height;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const mobile = w < 768;
      const n = Math.min(Math.round(w * h * density * (mobile ? 0.5 : 1)), mobile ? 140 : 420);
      stars = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.15 + 0.2,
        a: Math.random() * 0.7 + 0.2, s: Math.random() * 0.04 + 0.01, tw: Math.random() * Math.PI * 2, gold: Math.random() < 0.18,
      }));
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const st of stars) {
        const alpha = reduce ? st.a : st.a * (0.55 + 0.45 * Math.sin(t * 0.001 * (st.s * 40) + st.tw));
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fillStyle = st.gold ? `rgba(236,213,160,${alpha})` : `rgba(246,240,229,${alpha * 0.85})`;
        ctx.fill();
        if (!reduce) { st.y -= st.s; if (st.y < -2) { st.y = h + 2; st.x = Math.random() * w; } }
      }
    };

    const loop = (t: number) => { draw(t); if (visible && !reduce) raf = requestAnimationFrame(loop); };

    // Start after the browser is idle so the canvas never competes with first paint / hydration.
    const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    const startId = ric ? ric(() => { build(); draw(0); if (!reduce) raf = requestAnimationFrame(loop); }, { timeout: 1500 })
      : window.setTimeout(() => { build(); draw(0); if (!reduce) raf = requestAnimationFrame(loop); }, 300);

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting && document.visibilityState === "visible";
      cancelAnimationFrame(raf);
      if (visible && !reduce) raf = requestAnimationFrame(loop);
    });
    io.observe(canvas);
    const onVis = () => { visible = document.visibilityState === "visible"; cancelAnimationFrame(raf); if (visible && !reduce) raf = requestAnimationFrame(loop); };
    document.addEventListener("visibilitychange", onVis);
    const ro = new ResizeObserver(() => { build(); draw(0); });
    ro.observe(canvas);

    return () => {
      const cic = (window as unknown as { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;
      if (cic) cic(startId); else window.clearTimeout(startId);
      cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); document.removeEventListener("visibilitychange", onVis);
    };
  }, [density]);

  return <canvas ref={ref} aria-hidden className={"pointer-events-none absolute inset-0 h-full w-full " + className} />;
}
