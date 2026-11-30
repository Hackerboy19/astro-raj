import type { Metadata } from "next";
import Checkout from "@/components/shop/Checkout";
import { Breadcrumbs } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Secure Checkout", robots: { index: false, follow: false }, alternates: { canonical: "/checkout" } };

export default function CheckoutPage() {
  return (
    <section className="bg-cosmic-radial pb-24 pt-28 sm:pt-36">
      <div className="container-x">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Cart", href: "/cart" }, { label: "Checkout" }]} />
        <h1 className="display-lg mb-10">Secure checkout</h1>
        <Checkout />
      </div>
    </section>
  );
}
