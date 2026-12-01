import { Fragment, type ElementType, type ReactNode } from "react";

type Segment = string | { text: string; className?: string; as?: "em" | "span" };

/**
 * Heading with per-word motion, rendered on the server (no hydration mismatch, no layout shift).
 *  mode="scroll" → words rise from clipped lines when the heading enters view (MotionRoot adds .is-in)
 *  mode="hero"   → words rise immediately with CSS, staggered from `delay`, so above-the-fold text never waits for JS
 * Screen readers get the plain sentence via aria-label.
 */
export default function SplitText({
  as: Tag = "h2", segments, className = "", mode = "scroll", delay = 0, step = 0.055,
}: { as?: ElementType; segments: Segment[]; className?: string; mode?: "scroll" | "hero"; delay?: number; step?: number }) {
  const label = segments.map((s) => (typeof s === "string" ? s : s.text)).join(" ").replace(/\s+/g, " ").trim();
  let i = 0;
  const words = (seg: Segment): ReactNode[] => {
    const text = typeof seg === "string" ? seg : seg.text;
    const cls = typeof seg === "string" ? "" : seg.className ?? "";
    const Wrap = typeof seg !== "string" && seg.as === "em" ? "em" : "span";
    return text.split(/\s+/).filter(Boolean).map((w) => {
      const n = i++;
      const style = mode === "hero" ? { animationDelay: `${delay + n * step}s` } : ({ "--i": n } as React.CSSProperties);
      return (
        <Fragment key={n}>
          <span className="split-line" aria-hidden>
            <Wrap className={`split-word ${mode === "hero" ? "word-rise" : ""} ${cls}`} style={style}>{w}</Wrap>
          </span>{" "}
        </Fragment>
      );
    });
  };
  return (
    <Tag className={className} aria-label={label} {...(mode === "scroll" ? { "data-split": "" } : {})}>
      {segments.flatMap(words)}
    </Tag>
  );
}
