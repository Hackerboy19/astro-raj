import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import WhatsAppFab from "@/components/layout/WhatsAppFab";
import StickyBookBar from "@/components/layout/StickyBookBar";
import UtmCapture from "@/components/analytics/UtmCapture";
import ScrollProgress from "@/components/motion/ScrollProgress";
import { getContent, activePlans } from "@/lib/server/content-store";
import { site, CATEGORY_PAGES, SERVICE_NAMES, whatsappLink, pricingMatrix } from "@/lib/content";

const SERVICE_MENU = CATEGORY_PAGES.filter((c) => c.id !== "gemstones").map((c) => ({ href: `/services/${c.slug}`, label: SERVICE_NAMES[c.id], tagline: c.tagline, image: c.image }));

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [announcement, plans] = await Promise.all([getContent("announcement"), activePlans().catch(() => [])]);
  return (
    <>
      <ScrollProgress />
      <Header
        nav={[
          { label: "Home", href: "/" },
          { label: "About Rajat Thakur", href: "/about" },
          { label: "Consultations", href: "/book-consultation" },
          { label: "Vedic Services", href: "/services", submenu: SERVICE_MENU.map((m) => ({ label: m.label, href: m.href, description: m.tagline })) },
          { label: "Astro Raj Academy", href: "/courses" },
          { label: "Sacred Store", href: "/shop" },
          { label: "Contact", href: "/contact" },
        ]}
        phone={site.phone}
        cleanPhone={site.cleanPhone}
        whatsapp={whatsappLink()}
        topline={["Ashram: Rishikesh, Uttarakhand (Banks of Maa Ganga)", "Shri Vidya Diksha from Jagatguru Shankaracharya Swaroopananda Saraswati"]}
        mega={SERVICE_MENU}
        announcement={announcement ?? undefined}
      />
      <main id="main">{children}</main>
      <Footer hasMembership={plans.length > 0} />
      <UtmCapture />
      <WhatsAppFab href={whatsappLink()} />
      <StickyBookBar whatsapp={whatsappLink()} fromInr={Math.min(...pricingMatrix.map((t) => t.price))} />
    </>
  );
}
