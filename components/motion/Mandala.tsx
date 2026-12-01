/**
 * Fine-line Shri-Yantra-inspired mandala in antique gold. Purely decorative (aria-hidden),
 * very low contrast, and turns once every six minutes — disabled under reduced motion.
 */
export default function Mandala({ className = "", turning = true }: { className?: string; turning?: boolean }) {
  const petals = Array.from({ length: 16 }, (_, k) => k * 22.5);
  const lotus = Array.from({ length: 8 }, (_, k) => k * 45);
  const ticks = Array.from({ length: 72 }, (_, k) => k * 5);
  return (
    <svg aria-hidden viewBox="0 0 400 400" className={className} fill="none" stroke="currentColor" strokeWidth="0.6">
      <g className={turning ? "mandala-turn" : undefined} style={{ transformBox: "fill-box" }}>
        <circle cx="200" cy="200" r="196" />
        <circle cx="200" cy="200" r="186" strokeDasharray="1 5" />
        {ticks.map((a) => <line key={a} x1="200" y1="10" x2="200" y2={a % 30 === 0 ? 26 : 18} transform={`rotate(${a} 200 200)`} />)}
        <circle cx="200" cy="200" r="160" />
        {petals.map((a) => <path key={a} d="M200 42 C 214 70, 214 98, 200 118 C 186 98, 186 70, 200 42 Z" transform={`rotate(${a} 200 200)`} />)}
        <circle cx="200" cy="200" r="112" />
        {lotus.map((a) => <path key={a} d="M200 92 C 226 118, 226 146, 200 166 C 174 146, 174 118, 200 92 Z" transform={`rotate(${a} 200 200)`} />)}
        <circle cx="200" cy="200" r="70" />
        <polygon points="200,138 254,232 146,232" />
        <polygon points="200,262 146,168 254,168" />
        <polygon points="200,154 238,220 162,220" />
        <polygon points="200,246 162,180 238,180" />
        <circle cx="200" cy="200" r="22" />
        <circle cx="200" cy="200" r="3" fill="currentColor" />
      </g>
    </svg>
  );
}
