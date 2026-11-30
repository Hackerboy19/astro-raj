/** Animated zodiac wheel — 12 rashis with glyphs (text presentation), degree ticks, slow CSS rotation. */
const SIGNS = [["♈", "Mesha"], ["♉", "Vrishabha"], ["♊", "Mithuna"], ["♋", "Karka"], ["♌", "Simha"], ["♍", "Kanya"], ["♎", "Tula"], ["♏", "Vrischika"], ["♐", "Dhanu"], ["♑", "Makara"], ["♒", "Kumbha"], ["♓", "Meena"]];

export default function ZodiacWheel({ className = "", spin = "slower" }: { className?: string; spin?: "slow" | "slower" | "rev" | "none" }) {
  const anim = spin === "none" ? "" : spin === "rev" ? "animate-spin-rev" : spin === "slow" ? "animate-spin-slow" : "animate-spin-slower";
  return (
    <svg viewBox="0 0 400 400" aria-hidden className={`${anim} ${className}`} fill="none" stroke="currentColor">
      <circle cx="200" cy="200" r="198" strokeWidth="0.8" />
      <circle cx="200" cy="200" r="172" strokeWidth="0.6" />
      <circle cx="200" cy="200" r="138" strokeWidth="0.6" />
      {Array.from({ length: 72 }, (_, i) => (
        <line key={i} x1="200" y1="2" x2="200" y2={i % 6 === 0 ? 16 : 9} strokeWidth={i % 6 === 0 ? 0.9 : 0.5} transform={`rotate(${i * 5} 200 200)`} />
      ))}
      {SIGNS.map(([glyph, name], i) => (
        <g key={name} transform={`rotate(${i * 30} 200 200)`}>
          <line x1="200" y1="28" x2="200" y2="62" strokeWidth="0.6" transform="rotate(15 200 200)" />
          <text x="200" y="52" textAnchor="middle" fontSize="20" fill="currentColor" stroke="none" fontFamily="serif">{glyph + "︎"}</text>
          <text x="200" y="76" textAnchor="middle" fontSize="7.5" letterSpacing="1.5" fill="currentColor" stroke="none" opacity="0.75" fontFamily="serif">{name.toUpperCase()}</text>
        </g>
      ))}
    </svg>
  );
}
