"use client";
/** Magnetic CTA — follows the pointer slightly on fine-pointer devices (Framer Motion springs). */
import Link from "next/link";
import { motion, useMotionValue, useSpring, useReducedMotion } from "framer-motion";
import { useRef, type ReactNode } from "react";

type Props = { href: string; children: ReactNode; variant?: "gold" | "ghost"; className?: string; external?: boolean; ariaLabel?: string };

export default function MagneticButton({ href, children, variant = "gold", className = "", external, ariaLabel }: Props) {
  const ref = useRef<HTMLAnchorElement>(null);
  const reduce = useReducedMotion();
  const x = useMotionValue(0), y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 18, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 220, damping: 18, mass: 0.4 });

  const onMove = (e: React.PointerEvent) => {
    if (reduce || e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * 0.28);
    y.set((e.clientY - (r.top + r.height / 2)) * 0.4);
  };
  const reset = () => { x.set(0); y.set(0); };
  const cls = `${variant === "gold" ? "btn-gold" : "btn-ghost"} px-7 py-3.5 ${className}`;
  const inner = <motion.span style={{ x: sx, y: sy }} className="inline-flex items-center gap-2">{children}</motion.span>;

  return (
    <motion.span style={{ x: sx, y: sy, display: "inline-flex" }} onPointerMove={onMove} onPointerLeave={reset}>
      {external ? (
        <a ref={ref} href={href} target="_blank" rel="noopener noreferrer" aria-label={ariaLabel} className={cls}>{inner}</a>
      ) : (
        <Link ref={ref} href={href} aria-label={ariaLabel} className={cls}>{inner}</Link>
      )}
    </motion.span>
  );
}
