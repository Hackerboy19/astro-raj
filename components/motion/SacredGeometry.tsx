/**
 * Original sacred-geometry mandala (concentric rings, lotus petals, interlocking triangles).
 * Rotates slowly with pure CSS (GPU, zero JS). Hidden from assistive tech.
 */
export default function SacredGeometry({ className = "", spin = "slow" }: { className?: string; spin?: "slow" | "slower" | "rev" | "none" }) {
  const petals = Array.from({ length: 16 }, (_, i) => i * 22.5);
  const outer = Array.from({ length: 32 }, (_, i) => i * 11.25);
  const anim = spin === "none" ? "" : spin === "rev" ? "animate-spin-rev" : spin === "slower" ? "animate-spin-slower" : "animate-spin-slow";
  return (
    <svg viewBox="0 0 400 400" aria-hidden className={`${anim} ${className}`} fill="none" stroke="currentColor">
      <g strokeWidth="0.6" opacity="0.9">
        <circle cx="200" cy="200" r="196" />
        <circle cx="200" cy="200" r="188" strokeDasharray="1 5" />
        <circle cx="200" cy="200" r="168" />
        <circle cx="200" cy="200" r="122" />
        <circle cx="200" cy="200" r="70" />
        <circle cx="200" cy="200" r="6" />
      </g>
      <g strokeWidth="0.55" opacity="0.75">
        {outer.map((a) => (
          <path key={a} d="M200 32 Q 212 14 200 4 Q 188 14 200 32 Z" transform={`rotate(${a} 200 200)`} />
        ))}
      </g>
      <g strokeWidth="0.7">
        {petals.map((a) => (
          <path key={a} d="M200 78 C 222 100 222 128 200 150 C 178 128 178 100 200 78 Z" transform={`rotate(${a} 200 200)`} />
        ))}
      </g>
      <g strokeWidth="0.8" opacity="0.95">
        {[0, 1, 2, 3].map((i) => (
          <polygon key={"u" + i} points="200,100 286,250 114,250" transform={`translate(0 ${i * 10 - 12}) translate(200 200) scale(${1 - i * 0.17}) translate(-200 -200)`} />
        ))}
        {[0, 1, 2, 3, 4].map((i) => (
          <polygon key={"d" + i} points="200,300 286,150 114,150" transform={`translate(0 ${12 - i * 9}) translate(200 200) scale(${1 - i * 0.15}) translate(-200 -200)`} />
        ))}
      </g>
    </svg>
  );
}
