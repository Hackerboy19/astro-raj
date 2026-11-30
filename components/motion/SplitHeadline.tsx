"use client";
/** Animated headline entrance — words rise from a mask, staggered. Text stays real (SEO + screen readers). */
import { useEffect, useRef, type ElementType, type ReactNode } from "react";
import gsap from "gsap";

export default function SplitHeadline({
  as: Tag = "h1", className = "", children, delay = 0.15,
}: { as?: ElementType; className?: string; children: ReactNode; delay?: number }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const words = el.querySelectorAll<HTMLElement>("[data-w]");
    const tween = gsap.fromTo(words, { yPercent: 115, rotate: 2 }, { yPercent: 0, rotate: 0, duration: 1.15, ease: "power4.out", stagger: 0.06, delay });
    return () => { tween.kill(); };
  }, [delay]);

  // Styling of inline elements (e.g. gradient text) is pushed down onto each animated word,
  // because background-clip:text does not paint through transformed inline-block children.
  const wrap = (node: ReactNode, cls = ""): ReactNode => {
    if (typeof node === "string") {
      return node.split(/(\s+)/).map((part, i) =>
        /^\s+$/.test(part) ? part : (
          <span key={i} className="inline-block overflow-hidden pb-[0.12em] align-bottom">
            <span data-w className={"inline-block will-change-transform " + cls}>{part}</span>
          </span>
        ),
      );
    }
    if (Array.isArray(node)) return node.map((n, i) => <span key={i}>{wrap(n, cls)}</span>);
    if (node && typeof node === "object" && "props" in node) {
      const n = node as { type: ElementType; props: { children?: ReactNode; className?: string } };
      const T = n.type;
      return <T>{wrap(n.props.children, n.props.className ?? cls)}</T>;
    }
    return node;
  };

  return <Tag ref={ref} className={className}>{wrap(children)}</Tag>;
}
