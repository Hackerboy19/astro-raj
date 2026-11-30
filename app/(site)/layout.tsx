import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import WhatsAppFab from "@/components/layout/WhatsAppFab";
import StickyBookBar from "@/components/layout/StickyBookBar";
import { getContent, activePlans } from "@/lib/server/content-store";
import { nav, site, CATEGORY_PAGES, whatsappLink, pricingMatrix } from "@/lib/content";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [announcement, plans] = await Promise.all([getContent("announcement"), activePlans().catch(() => [])]);
  return (
    <>
      <Header
        nav={nav.flatMap((n) => (n.href === "/kundli" ? [n, { label: "Reports", href: "/reports" }] : [n]))}
        phone={site.phone}
        cleanPhone={site.cleanPhone}
        whatsapp={whatsappLink()}
        topline={["Ashram: Rishikesh, Uttarakhand (Banks of Maa Ganga)", "Shri Vidya Diksha from Jagatguru Shankaracharya Swaroopananda Saraswati"]}
        mega={CATEGORY_PAGES.map((c) => ({ href: `/services/${c.slug}`, label: c.label, tagline: c.tagline, image: c.image }))}
        announcement={announcement ?? undefined}
      />
      <main id="main">{children}</main>
      <Footer hasMembership={plans.length > 0} />
      <WhatsAppFab href={whatsappLink()} />
      <StickyBookBar whatsapp={whatsappLink()} fromInr={Math.min(...pricingMatrix.map((t) => t.price))} />
    </>
  );
}
