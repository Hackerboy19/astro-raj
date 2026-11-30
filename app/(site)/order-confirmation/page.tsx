import type { Metadata } from "next";
import Link from "next/link";
import { Check, MessageCircle } from "lucide-react";
import { whatsappLink } from "@/lib/content";

export const metadata: Metadata = { title: "Order Confirmation", robots: { index: false, follow: false } };

export default async function OrderConfirmation({ searchParams }: { searchParams: Promise<{ id?: string; paid?: string; status?: string }> }) {
  const sp = await searchParams;
  const id = (sp.id ?? "").replace(/[^A-Z0-9-]/gi, "").slice(0, 30);
  const paid = sp.paid === "1";
  const intl = sp.status === "awaiting_shipping_quote";
  return (
    <section className="bg-cosmic-radial pb-24 pt-36">
      <div className="container-x">
        <div className="card-cosmic mx-auto max-w-2xl p-8 text-center sm:p-12" role="status">
          <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-gold text-midnight shadow-[var(--shadow-glow)]"><Check className="h-9 w-9" /></div>
          <p className="eyebrow mt-8">{paid ? "Payment successful" : "Order received"}</p>
          <h1 className="display-md mt-3">{paid ? "Thank you — your order is confirmed." : intl ? "Your international order request is received." : "We have received your order."}</h1>
          {id && <p className="mt-4 text-lavender">Order reference <strong className="text-gold-bright">{id}</strong></p>}
          <p className="mx-auto mt-4 max-w-md text-sm text-lavender">
            {paid ? "A confirmation email is on its way. Consecrated items are energized in Rishikesh before dispatch; we will share tracking details once shipped. Course access details are sent by the Academy team."
              : intl ? "We will confirm international courier charges and send you a secure payment link on WhatsApp and email."
              : "Our team will share secure payment details on WhatsApp shortly."}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a href={whatsappLink(`Hari Om! My Astro Raj order reference is ${id}.`)} target="_blank" rel="noopener noreferrer" className="btn-gold"><MessageCircle className="h-4 w-4" />WhatsApp us</a>
            <Link href="/shop" className="btn-ghost">Continue shopping</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
