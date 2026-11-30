"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { GRAHA_ABBR, SIGNS, type Position } from "@/lib/kundli/engine";

// House anchor points (house 1 = top diamond, counter-clockwise) and where the sign number sits.
const HOUSE: { c: [number, number]; s: [number, number] }[] = [
  { c: [200, 105], s: [200, 182] }, { c: [100, 48], s: [100, 88] }, { c: [48, 100], s: [88, 100] }, { c: [105, 200], s: [182, 200] },
  { c: [48, 300], s: [88, 300] }, { c: [100, 352], s: [100, 312] }, { c: [200, 295], s: [200, 218] }, { c: [300, 352], s: [300, 312] },
  { c: [352, 300], s: [312, 300] }, { c: [295, 200], s: [218, 200] }, { c: [352, 100], s: [312, 100] }, { c: [300, 48], s: [300, 88] },
];

/** North-Indian style diamond chart. `mode` D1 uses rashi signs, D9 uses navamsa signs. Empty state shows the frame only. */
export default function NorthIndianChart({ positions, lagnaSign, mode = "D1", title }: { positions?: Position[]; lagnaSign?: number; mode?: "D1" | "D9"; title?: string }) {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = ref.current;
    if (!svg || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lines = svg.querySelectorAll<SVGGeometryElement>("[data-frame]");
    lines.forEach((l) => { const len = l.getTotalLength(); gsap.set(l, { strokeDasharray: len, strokeDashoffset: len }); });
    const tl = gsap.timeline();
    tl.to(lines, { strokeDashoffset: 0, duration: 1.4, ease: "power2.inOut", stagger: 0.12 })
      .from(svg.querySelectorAll("[data-sign]"), { opacity: 0, duration: 0.5, stagger: 0.03 }, "-=0.6")
      .from(svg.querySelectorAll("[data-graha]"), { opacity: 0, scale: 0.4, transformOrigin: "center", duration: 0.6, stagger: 0.05, ease: "back.out(2)" }, "-=0.2");
    return () => { tl.kill(); };
  }, [positions, lagnaSign, mode]);

  const ascSign = mode === "D9" && positions ? positions.find((p) => p.name === "Lagna")?.navamsaSign ?? 0 : lagnaSign ?? 0;
  const byHouse: Record<number, Position[]> = {};
  positions?.forEach((p) => {
    const sign = mode === "D9" ? p.navamsaSign : p.sign;
    const h = ((sign - ascSign + 12) % 12);
    (byHouse[h] ??= []).push(p);
  });

  return (
    <figure className="w-full">
      <svg ref={ref} viewBox="0 0 400 400" role="img" aria-label={title ?? `${mode} chart`} className="h-auto w-full">
        <defs>
          <linearGradient id="kgold" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#f0dcae" /><stop offset="1" stopColor="#b8955a" /></linearGradient>
          <radialGradient id="kbg"><stop offset="0" stopColor="#1d2650" /><stop offset="1" stopColor="#0f1531" /></radialGradient>
        </defs>
        <rect x="4" y="4" width="392" height="392" rx="10" fill="url(#kbg)" />
        <g fill="none" stroke="url(#kgold)" strokeWidth="1.4">
          <rect data-frame x="8" y="8" width="384" height="384" rx="6" />
          <line data-frame x1="8" y1="8" x2="392" y2="392" />
          <line data-frame x1="392" y1="8" x2="8" y2="392" />
          <polygon data-frame points="200,8 392,200 200,392 8,200" />
        </g>
        {HOUSE.map((h, i) => {
          const sign = (ascSign + i) % 12;
          const list = byHouse[i] ?? [];
          return (
            <g key={i}>
              <text data-sign x={h.s[0]} y={h.s[1]} textAnchor="middle" dominantBaseline="middle" fontSize="11" fill="#b8b4c8" opacity={positions ? 0.9 : 0.6}>{sign + 1}</text>
              {list.map((p, j) => {
                const cols = list.length > 3 ? 2 : 1;
                const row = cols === 2 ? Math.floor(j / 2) : j;
                const col = cols === 2 ? j % 2 : 0;
                const rows = Math.ceil(list.length / cols);
                const x = h.c[0] + (cols === 2 ? (col === 0 ? -15 : 15) : 0);
                const y = h.c[1] + (row - (rows - 1) / 2) * 15;
                return (
                  <text data-graha key={p.name} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize="13" fontWeight={p.name === "Lagna" ? 700 : 600}
                    fill={p.name === "Lagna" ? "#ecd5a0" : "#f6f0e5"}>
                    {GRAHA_ABBR[p.name]}{p.retrograde && p.name !== "Rahu" && p.name !== "Ketu" ? "ᴿ" : ""}
                  </text>
                );
              })}
            </g>
          );
        })}
      </svg>
      {positions && <figcaption className="mt-2 text-center text-xs text-lavender">{mode === "D1" ? "Rashi chart (D1)" : "Navamsa chart (D9)"} · Lagna: {SIGNS[ascSign]}</figcaption>}
    </figure>
  );
}
