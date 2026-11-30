import type { Metadata } from "next";
import { PageHero } from "@/components/ui/primitives";
import RichText from "@/components/ui/RichText";
import { pages } from "@/lib/content";

const clean = (t: string) => t.split(" | ")[0];

export function legalMeta(path: string): Metadata {
  const p = pages[path];
  return { title: clean(p?.title ?? "Policy"), description: p?.description, alternates: { canonical: path } };
}

/** Legal copy is rendered verbatim from the previous site (no rewording of policy terms). */
export default function LegalPage({ path }: { path: string }) {
  const p = pages[path];
  const h1 = p.text.split("\n").find((l) => l.startsWith("# "))?.slice(2) ?? clean(p.title);
  const updated = p.text.split("\n").find((l) => /^Last Updated/i.test(l));
  return (
    <>
      <PageHero crumbs={[{ label: "Home", href: "/" }, { label: h1 }]} eyebrow="Astro Raj policies" title={h1} lead={updated} />
      <section className="bg-midnight pb-24">
        <div className="container-x max-w-3xl">
          <RichText text={p.text.split("\n").filter((l) => !/^Last Updated/i.test(l)).join("\n")} />
        </div>
      </section>
    </>
  );
}
