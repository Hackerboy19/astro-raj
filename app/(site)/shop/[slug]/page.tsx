import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, Check, MessageCircle, PackageCheck, RotateCcw, ShieldCheck, Sparkles } from "lucide-react";
import { Breadcrumbs, Price } from "@/components/ui/primitives";
import ProductGallery from "@/components/shop/ProductGallery";
import ProductBuyBox from "@/components/shop/ProductBuyBox";
import { ProductCard } from "@/components/cards/Cards";
import { getProduct, products, whatsappLink } from "@/lib/content";
import { absoluteUrl } from "@/lib/format";
import { applyOverrides } from "@/lib/server/commerce";

export const revalidate = 300;

export const dynamicParams = false;
export const generateStaticParams = () => products.map((p) => ({ slug: p.slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = getProduct((await params).slug);
  if (!p) return {};
  // Some catalogue items share a name (different SKUs/prices) and some descriptions open with shared boilerplate,
  // so titles carry the SKU when needed and descriptions always lead with the product name.
  const sameName = products.filter((x) => x.name === p.name).length > 1;
  const body = (p.shortDescription || p.description || "").replace(/\s+/g, " ").trim();
  const desc = `${p.name}${sameName && p.sku ? ` (${p.sku})` : ""} — ${body}`;
  return {
    title: `${p.name}${sameName && p.sku ? ` · ${p.sku}` : ""} | Astro Raj Sacred Shop`,
    description: desc.length > 158 ? desc.slice(0, 155).replace(/\s+\S*$/, "") + "…" : desc,
    alternates: { canonical: `/shop/${p.slug}` }, openGraph: { images: p.images.slice(0, 1) },
  };
}

import { getContent } from "@/lib/server/content-store";
import { Truck } from "lucide-react";

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const base = getProduct((await params).slug);
  if (!base) notFound();
  const [[p], ship] = await Promise.all([applyOverrides([base]), getContent("shippingInfo")]);
  const related = products.filter((x) => x.category === p.category && x.slug !== p.slug && x.inStock).slice(0, 4);
  const jsonLd = {
    "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.shortDescription, sku: p.sku, image: p.images.map((i) => absoluteUrl(i)),
    brand: { "@type": "Brand", name: "Astro Raj" }, category: p.categoryLabel,
    offers: { "@type": "Offer", url: absoluteUrl(`/shop/${p.slug}`), priceCurrency: "INR", price: p.price, availability: p.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", itemCondition: "https://schema.org/NewCondition" },
  };
  return (
    <>
      <section className="bg-cosmic-radial pb-20 pt-28 sm:pt-36">
        <div className="container-x">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Shop", href: "/shop" }, { label: p.categoryLabel, href: `/shop?category=${p.category}` }, { label: p.name }]} />
          <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
            <ProductGallery images={p.images} name={p.name} />
            <div>
              <p className="eyebrow">{p.categoryLabel}</p>
              <h1 className="mt-3 font-[family-name:var(--font-display)] text-4xl leading-tight sm:text-5xl">{p.name}</h1>
              <p className="mt-4 text-lavender">{p.shortDescription}</p>
              <div className="mt-6"><Price k={`product:${p.slug}`} price={p.price} original={p.originalPrice} size="lg" /><p className="mt-1 text-xs text-lavender">Inclusive of all taxes{p.sku ? ` · SKU ${p.sku}` : ""}</p></div>
              {p.certified && (
                <div className="mt-6 flex gap-3 rounded-2xl border border-gold/25 bg-gold/[0.06] p-4">
                  <BadgeCheck className="h-6 w-6 shrink-0 text-gold" />
                  <div className="text-sm"><p className="font-semibold text-ivory">Certified</p><p className="text-lavender">{p.certificationAuthority}{p.origin ? ` · Origin: ${p.origin}` : ""}</p></div>
                </div>
              )}
              <ProductBuyBox product={{ slug: p.slug, name: p.name, price: p.price, image: p.images[0], inStock: p.inStock }} />
              <a href={whatsappLink(`Hari Om Guruji! I would like guidance on whether ${p.name} suits my chart.`)} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 text-sm text-gold hover:underline"><MessageCircle className="h-4 w-4" />Not sure it suits your chart? Ask Rajat Thakur</a>
              <ul className="mt-8 grid gap-3 text-xs text-lavender sm:grid-cols-3">
                <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-gold" />Secure Razorpay checkout</li>
                <li className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-gold" />Energized in Rishikesh</li>
                <li className="flex items-center gap-2"><RotateCcw className="h-4 w-4 text-gold" /><Link href="/refund-policy" className="hover:text-gold">Damage replacement policy</Link></li>
              </ul>
              <div className="mt-6 rounded-2xl border border-gold/12 bg-cosmic/50 p-4 text-xs leading-relaxed text-lavender">
                <p className="mb-1.5 flex items-center gap-2 font-semibold text-ivory"><Truck className="h-4 w-4 text-gold" />Shipping</p>
                <p><span className="text-ivory">India:</span> {ship.domestic}</p>
                <p className="mt-1"><span className="text-ivory">International:</span> {ship.international}</p>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="bg-midnight py-20">
        <div className="container-x grid gap-12 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-10">
            <div data-reveal><h2 className="display-md">About this sacred article</h2><p className="mt-4 whitespace-pre-line leading-relaxed text-lavender">{p.description}</p></div>
            {!!p.spiritualBenefits?.length && (
              <div data-reveal>
                <h2 className="display-md">Spiritual benefits</h2>
                <ul className="mt-5 space-y-3">{p.spiritualBenefits.map((b) => <li key={b} className="flex gap-3 text-sm text-lavender"><Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" />{b}</li>)}</ul>
              </div>
            )}
          </div>
          <div className="space-y-6">
            {p.specifications && Object.keys(p.specifications).length > 0 && (
              <div data-reveal className="card-cosmic p-6">
                <h2 className="font-[family-name:var(--font-display)] text-2xl">Specifications</h2>
                <dl className="mt-4 divide-y divide-gold/10 text-sm">
                  {Object.entries(p.specifications).map(([k, v]) => <div key={k} className="grid grid-cols-[120px_1fr] gap-3 py-2.5"><dt className="text-lavender">{k}</dt><dd>{v}</dd></div>)}
                </dl>
              </div>
            )}
            {!!p.suitableZodiac?.length && (
              <div data-reveal className="card-cosmic p-6"><h2 className="font-[family-name:var(--font-display)] text-2xl">Traditionally suited for</h2>
                <div className="mt-4 flex flex-wrap gap-2">{p.suitableZodiac.map((z) => <span key={z} className="chip">{z}</span>)}</div>
                <p className="mt-4 text-xs text-lavender">Wear gemstones only after a chart-based recommendation.</p></div>
            )}
            <div data-reveal className="flex gap-3 rounded-2xl border border-gold/15 p-5 text-xs text-lavender"><PackageCheck className="h-5 w-5 shrink-0 text-gold" />If an article arrives damaged in transit, notify us within 48 hours of delivery with unboxing photos or video for a replacement or full refund after inspection.</div>
          </div>
        </div>
      </section>
      {related.length > 0 && (
        <section className="bg-cosmic-radial py-20"><div className="container-x"><h2 className="display-md mb-10">More from {p.categoryLabel}</h2><div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{related.map((r) => <ProductCard key={r.slug} product={r} />)}</div></div></section>
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
