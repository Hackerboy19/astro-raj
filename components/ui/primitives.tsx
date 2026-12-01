import SplitText from "@/components/motion/SplitText";
import Mandala from "@/components/motion/Mandala";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { inr, discountPct, cn, absoluteUrl } from "@/lib/format";
import { Money } from "@/lib/prices-client";

export function SectionHeading({
  eyebrow, title, lead, align = "center", tone = "dark", className = "",
}: { eyebrow?: string; title: ReactNode; lead?: ReactNode; align?: "center" | "left"; tone?: "dark" | "light"; className?: string }) {
  return (
    <div className={cn(align === "center" ? "mx-auto max-w-3xl text-center" : "max-w-2xl", className)}>
      {eyebrow && (
        <div data-reveal className={cn("mb-4 flex items-center gap-3", align === "center" && "justify-center")}>
          <span className="h-px w-8 bg-gold/60" />
          <span className={cn("eyebrow", tone === "light" && "text-gold-deep")}>{eyebrow}</span>
          <span className="h-px w-8 bg-gold/60" />
        </div>
      )}
      {typeof title === "string"
        ? <SplitText className={cn("display-lg", tone === "light" ? "text-ink" : "text-ivory")} segments={[title]} />
        : <h2 data-reveal className={cn("display-lg", tone === "light" ? "text-ink" : "text-ivory")}>{title}</h2>}
      {lead && <p data-reveal className={cn("mt-5 text-base leading-relaxed sm:text-lg", tone === "light" ? "text-lavender" : "text-lavender")}>{lead}</p>}
    </div>
  );
}

export function Price({ price, original, size = "md", tone = "dark", k }: { price: number; original?: number; size?: "sm" | "md" | "lg"; tone?: "dark" | "light"; k?: string }) {
  if (k) return <Money k={k} inr={price} compare={original ?? null} className={cn("font-[family-name:var(--font-display)] font-semibold", tone === "dark" ? "text-gold-bright" : "text-ink", size === "lg" ? "text-4xl" : size === "md" ? "text-2xl" : "text-xl")} />;
  const off = discountPct(price, original);
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2">
      <span className={cn("font-[family-name:var(--font-display)] font-semibold", tone === "dark" ? "text-gold-bright" : "text-ink",
        size === "lg" ? "text-4xl" : size === "md" ? "text-2xl" : "text-xl")}>{inr(price)}</span>
      {off > 0 && original && (
        <>
          <s className={cn("text-sm", tone === "dark" ? "text-lavender" : "text-lavender")}>{inr(original)}</s>
          <span className="text-xs font-semibold text-success">{off}% off</span>
        </>
      )}
    </span>
  );
}

export function Breadcrumbs({ items, tone = "dark" }: { items: { label: string; href?: string }[]; tone?: "dark" | "light" }) {
  const jsonLd = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.label, ...(it.href ? { item: absoluteUrl(it.href) } : {}) })),
  };
  return (
    <nav aria-label="Breadcrumb" className="mb-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ol className={cn("flex flex-wrap items-center gap-1.5 text-xs", tone === "dark" ? "text-lavender" : "text-lavender")}>
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <span aria-hidden className="text-gold">/</span>}
            {it.href ? <Link href={it.href} className="-my-3 inline-block py-3 hover:text-gold">{it.label}</Link> : <span aria-current="page" className={tone === "dark" ? "text-ivory" : "text-ink"}>{it.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PageHero({
  eyebrow, title, lead, image, children, crumbs,
}: { eyebrow?: string; title: ReactNode; lead?: ReactNode; image?: string; children?: ReactNode; crumbs?: { label: string; href?: string }[] }) {
  return (
    <section className="paper relative isolate overflow-hidden bg-cosmic-radial pt-32 pb-16 sm:pt-40 sm:pb-24">
      <Mandala className="pointer-events-none absolute -right-56 -top-40 -z-10 h-[640px] w-[640px] text-gold-deep/[0.1]" />
      {image && (
        <div className="absolute inset-0 -z-0 opacity-25">
          <Image src={image} alt="" fill priority quality={45} sizes="100vw" className="object-cover" data-parallax="0.12" />
          <div className="absolute inset-0 bg-gradient-to-b from-midnight/70 via-midnight/80 to-midnight" />
        </div>
      )}
      <div className="container-x relative">
        {crumbs && <Breadcrumbs items={crumbs} />}
        {eyebrow && <p className="eyebrow mb-4">{eyebrow}</p>}
        {typeof title === "string"
          ? <SplitText as="h1" mode="hero" delay={0.05} className="display-xl max-w-4xl" segments={[title]} />
          : <h1 className="display-xl max-w-4xl rise-in">{title}</h1>}
        {lead && <p className="lead mt-6 max-w-2xl rise-in" style={{ animationDelay: "0.35s" }}>{lead}</p>}
        {children}
      </div>
    </section>
  );
}

export function GoldDivider({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={cn("flex items-center gap-4 text-gold", className)}>
      <span className="gold-rule flex-1" />
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1"><path d="M10 1 L13 10 L10 19 L7 10 Z" /><circle cx="10" cy="10" r="2.2" /></svg>
      <span className="gold-rule flex-1" />
    </div>
  );
}
