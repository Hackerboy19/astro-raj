import type { Metadata } from "next";
import { Suspense } from "react";
import { BadgeCheck, Flame, PackageCheck, ShieldCheck } from "lucide-react";
import { PageHero } from "@/components/ui/primitives";
import ShopBrowser from "@/components/shop/ShopBrowser";
import { SHOP_CATEGORIES, products } from "@/lib/content";
import { applyOverrides } from "@/lib/server/commerce";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Sacred Shop — Certified Gemstones, Rudraksha, Yantras & Malas",
  description: "100% natural, lab-tested gemstones, Nepali Rudraksha, Siddh Yantras, japa malas and spiritual articles energized in Rishikesh by Astrologer Rajat Thakur.",
  alternates: { canonical: "/shop" },
};

export default async function ShopPage() {
  const live = await applyOverrides(products);
  return (
    <>
      <PageHero crumbs={[{ label: "Home", href: "/" }, { label: "Shop" }]} eyebrow="Consecrated Store"
        title={<>Consecrated gemstones & <em className="gold-text">sacred articles</em></>}
        lead="100% natural, lab-tested gemstones and Siddh spiritual articles energized in Rishikesh with Vedic mantras. Gemstones are recommended strictly according to your Lagna and functional benefic planets."
        image="/images/services/gemstone-consultation-natural-gems.jpg">
        <ul className="mt-9 grid max-w-3xl grid-cols-2 gap-3 text-xs text-lavender sm:grid-cols-4">
          {[[BadgeCheck, "Lab-certified gemstones"], [Flame, "Pran-Pratishtha in Rishikesh"], [ShieldCheck, "Secure Razorpay checkout"], [PackageCheck, "Damage-in-transit replacement"]].map(([I, t]) => {
            const Icon = I as typeof BadgeCheck;
            return <li key={t as string} className="flex items-center gap-2 rounded-xl border border-gold/15 bg-midnight/50 p-3"><Icon className="h-4 w-4 shrink-0 text-gold" />{t as string}</li>;
          })}
        </ul>
      </PageHero>
      <section className="bg-midnight pb-24 pt-6">
        <div className="container-x">
          <Suspense fallback={<div className="h-96" />}><ShopBrowser products={live} categories={SHOP_CATEGORIES} /></Suspense>
        </div>
      </section>
    </>
  );
}
