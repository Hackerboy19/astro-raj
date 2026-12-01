/** Ornamental divider: two fine rules and a lotus-diamond, drawn on when scrolled into view (data-draw). */
export default function Ornament({ className = "", width = 220 }: { className?: string; width?: number }) {
  const mid = width / 2;
  return (
    <svg aria-hidden data-draw viewBox={`0 0 ${width} 24`} width={width} height="24" className={`text-gold-deep ${className}`} fill="none" stroke="currentColor" strokeWidth="1">
      <line x1="0" y1="12" x2={mid - 22} y2="12" />
      <line x1={mid + 22} y1="12" x2={width} y2="12" />
      <path d={`M${mid} 2 L${mid + 10} 12 L${mid} 22 L${mid - 10} 12 Z`} />
      <path d={`M${mid - 18} 12 C ${mid - 14} 6, ${mid - 10} 6, ${mid - 10} 12`} />
      <path d={`M${mid + 18} 12 C ${mid + 14} 6, ${mid + 10} 6, ${mid + 10} 12`} />
      <circle cx={mid} cy="12" r="2" />
    </svg>
  );
}
