/** Planetary orbital motion — nine grahas on tilted orbits, CSS-only animation. */
const GRAHAS = [
  { r: 70, d: 18, size: 5, color: "#ecd5a0" },
  { r: 98, d: 27, size: 4, color: "#b8b4c8" },
  { r: 126, d: 39, size: 6, color: "#e3a477" },
  { r: 154, d: 52, size: 4.5, color: "#d8b978" },
  { r: 182, d: 70, size: 7, color: "#f3e1b3" },
  { r: 210, d: 94, size: 5.5, color: "#9f8fc7" },
];

export default function Orbits({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none ${className}`} style={{ perspective: "900px" }}>
      <div className="relative h-full w-full" style={{ transform: "rotateX(64deg)", transformStyle: "preserve-3d" }}>
        {GRAHAS.map((g, i) => (
          <div
            key={i}
            className="absolute left-1/2 top-1/2 rounded-full border border-gold/20 motion-safe:animate-[spin_var(--d)_linear_infinite]"
            style={{ width: g.r * 2, height: g.r * 2, marginLeft: -g.r, marginTop: -g.r, ["--d" as string]: `${g.d}s`, animationDelay: `-${i * 7}s` }}
          >
            <span
              className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{ width: g.size * 2, height: g.size * 2, background: g.color, boxShadow: `0 0 14px 2px ${g.color}88` }}
            />
          </div>
        ))}
        <div className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/80 shadow-[0_0_60px_20px_rgba(216,185,120,0.45)]" />
      </div>
    </div>
  );
}
