"use client";
/** Slim reading-progress line at the very top of the viewport (transform-only, spring-smoothed). */
import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";

export default function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const reduce = useReducedMotion();
  const x = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 });
  return <motion.div aria-hidden className="fixed inset-x-0 top-0 z-[70] h-[2px] origin-left bg-terracotta" style={{ scaleX: reduce ? scrollYProgress : x }} />;
}
