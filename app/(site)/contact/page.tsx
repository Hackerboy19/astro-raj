import type { Metadata } from "next";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { PageHero } from "@/components/ui/primitives";
import ContactForm from "@/components/booking/ContactForm";
import { site, whatsappLink } from "@/lib/content";

export const metadata: Metadata = {
  title: "Contact & Ashram Directions",
  description: "Contact Astrologer Rajat Thakur — phone, WhatsApp, email and directions to the Rishikesh ashram at Muni Ki Reti, Uttarakhand.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  const channels = [
    { icon: Phone, label: "Call", value: site.phone, href: `tel:${site.cleanPhone}` },
    { icon: MessageCircle, label: "WhatsApp", value: "Chat with Rajat Thakur's team", href: whatsappLink() },
    { icon: Mail, label: "Email", value: site.email, href: `mailto:${site.email}` },
    { icon: Clock, label: "Consultation timings", value: site.officeHours },
  ];
  return (
    <>
      <PageHero crumbs={[{ label: "Home", href: "/" }, { label: "Contact" }]} eyebrow="We are here to assist you" title={<>Contact Astrologer <em className="gold-text">Rajat Thakur</em></>}
        lead="Have questions regarding personal consultations, Rishikesh puja muhurat, or certified gemstones? Reach us directly or send a message to Rajat Thakur." image="/images/ashram-sanctuary-bg.jpg" />
      <section className="bg-midnight pb-24">
        <div className="container-x grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="space-y-4">
            {channels.map((c) => {
              const inner = (<><span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-gold/30 text-gold"><c.icon className="h-5 w-5" /></span><span><span className="block text-[11px] uppercase tracking-[0.16em] text-lavender">{c.label}</span><span className="mt-0.5 block text-ivory">{c.value}</span></span></>);
              return c.href ? (
                <a key={c.label} href={c.href} target={c.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" data-reveal className="card-cosmic flex items-center gap-4 p-5 transition hover:border-gold/40">{inner}</a>
              ) : <div key={c.label} data-reveal className="card-cosmic flex items-center gap-4 p-5">{inner}</div>;
            })}
            <div data-reveal className="card-cosmic overflow-hidden">
              <div className="flex gap-3 p-5"><MapPin className="h-5 w-5 shrink-0 text-gold" /><div><p className="font-semibold">Rishikesh Ashram Location</p><p className="mt-1 text-sm text-lavender">{site.address}</p></div></div>
              <iframe title="Map to Astro Raj ashram, Muni Ki Reti, Rishikesh" src={site.mapEmbedUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-64 w-full border-0 grayscale-[30%]" />
            </div>
          </div>
          <div data-reveal className="card-cosmic p-6 sm:p-9">
            <h2 className="display-md">Send a message to Rajat Thakur</h2>
            <p className="mt-2 text-sm text-lavender">Fill in your details below and our Rishikesh team will get back to you with guidance.</p>
            <div className="mt-8"><ContactForm /></div>
          </div>
        </div>
      </section>
    </>
  );
}
