import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Check, Crown } from "lucide-react";
import { PageHero } from "@/components/ui/primitives";
import { MembershipBuy } from "@/components/revenue/ReportForms";
import { Money } from "@/lib/prices-client";
import { activePlans } from "@/lib/server/content-store";
import { resolvePrice } from "@/lib/server/prices";

// Rendered per request: the page appears or 404s the moment admin publishes or withdraws a plan.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Astro Raj Membership", description: "Premium membership plans by Astrologer Rajat Thakur.", alternates: { canonical: "/membership" } };

export default async function MembershipPage() {
  const plans = (await Promise.all((await activePlans()).map(async (p) => ({ ...p, price: await resolvePrice(`membership:${p.code}`, "INR") })))).filter((p) => p.price && p.price.amount > 0);
  if (!plans.length) notFound(); // not published until a plan is active and priced
  return (
    <>
      <PageHero crumbs={[{ label: "Home", href: "/" }, { label: "Membership" }]} eyebrow="Astro Raj Membership" title={<>Ongoing guidance on <em className="gold-text">your path</em></>} lead="Choose the plan that suits your journey." />
      <section className="bg-midnight pb-24">
        <div className="container-x grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {plans.map((p) => (
            <article key={p.code} className="card-cosmic flex flex-col p-7">
              <Crown className="h-6 w-6 text-gold" />
              <h2 className="mt-4 font-[family-name:var(--font-display)] text-3xl">{p.name}</h2>
              <p className="mt-1 text-sm text-lavender">{p.summary}</p>
              <p className="mt-5"><Money k={`membership:${p.code}`} inr={p.price!.amount} compare={p.price!.compareAt} className="font-[family-name:var(--font-display)] text-4xl text-gold-bright" /><span className="ml-1 text-xs text-lavender">/ {p.duration_days} days</span></p>
              <ul className="my-6 flex-1 space-y-2">{p.benefits.map((b) => <li key={b} className="flex gap-2 text-sm text-lavender"><Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" />{b}</li>)}</ul>
              <MembershipBuy plan={p.code} name={p.name} inr={p.price!.amount} />
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
