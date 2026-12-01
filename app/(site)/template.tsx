"use client";
/**
 * Route transitions. The first page a visitor lands on renders instantly (protects LCP);
 * later client-side navigations get a short rise + fade. Instant under reduced motion.
 */
import { useEffect } from "react";
import { motion, useReducedMotion } from "framer-motion";

let navigated = false;

export default function Template({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  const animate = navigated && !reduce;
  useEffect(() => { navigated = true; }, []);
  if (!animate) return <>{children}</>;
  return <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>{children}</motion.div>;
}
