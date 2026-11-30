import type { Metadata } from "next";
import Checkout from "@/components/shop/Checkout";
import { Breadcrumbs } from "@/components/ui/primitives";
import { getContent } from "@/lib/server/content-store";

export const metadata: Metadata = { title: "Secure Checkout", robots: { index: false, follow: false }, alternates: { canonical: "/checkout" } };

export default async function CheckoutPage() {
  const ship = await getContent("shippingInfo");
  return (
    <section className="bg-cosmic-radial pb-24 pt-28 sm:pt-36">
      <div className="container-x">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Cart", href: "/cart" }, { label: "Checkout" }]} />
        <h1 className="display-lg mb-10">Secure checkout</h1>
        <Checkout />
        <aside className="mt-10 max-w-3xl rounded-2xl border border-gold/12 bg-cosmic/50 p-5 text-xs leading-relaxed text-lavender">
          <p className="mb-1 font-semibold uppercase tracking-[0.16em] text-gold/90">Shipping information</p>
          <p><span className="text-ivory/90">India:</span> {ship.domestic}</p>
          <p className="mt-1"><span className="text-ivory/90">International:</span> {ship.international}</p>
        </aside>
      </div>
    </section>
  );
}
