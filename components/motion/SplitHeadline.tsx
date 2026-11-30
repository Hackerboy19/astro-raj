/**
 * Animated headline entrance — words rise from a mask with a CSS stagger.
 * Pure CSS (no hydration wait) so the hero text paints immediately and LCP is not delayed.
 * Text stays real for SEO and screen readers; disabled under prefers-reduced-motion.
 */
import type { ElementType, ReactNode } from "react";

export default function SplitHeadline({
  as: Tag = "h1", className = "", children, delay = 0.1,
}: { as?: ElementType; className?: string; children: ReactNode; delay?: number }) {
  let i = 0;
  // Styling of inline elements (e.g. gradient text) is pushed down onto each animated word,
  // because background-clip:text does not paint through transformed inline-block children.
  const wrap = (node: ReactNode, cls = ""): ReactNode => {
    if (typeof node === "string") {
      return node.split(/(\s+)/).map((part, k) =>
        /^\s+$/.test(part) ? part : (
          <span key={k} className="inline-block overflow-hidden pb-[0.12em] align-bottom">
            <span className={"word-rise inline-block " + cls} style={{ animationDelay: `${delay + i++ * 0.035}s` }}>{part}</span>
          </span>
        ),
      );
    }
    if (Array.isArray(node)) return node.map((n, k) => <span key={k}>{wrap(n, cls)}</span>);
    if (node && typeof node === "object" && "props" in node) {
      const n = node as { type: ElementType; props: { children?: ReactNode; className?: string } };
      const T = n.type;
      return <T>{wrap(n.props.children, n.props.className ?? cls)}</T>;
    }
    return node;
  };
  return <Tag className={className}>{wrap(children)}</Tag>;
}
