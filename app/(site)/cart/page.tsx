import type { Metadata } from "next";
import CartView from "@/components/shop/CartView";
import { Breadcrumbs } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Your Cart", robots: { index: false, follow: false }, alternates: { canonical: "/cart" } };

export default function CartPage() {
  return (
    <section className="bg-cosmic-radial pb-24 pt-28 sm:pt-36">
      <div className="container-x">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Cart" }]} />
        <h1 className="display-lg mb-10">Your sacred cart</h1>
        <CartView />
      </div>
    </section>
  );
}
