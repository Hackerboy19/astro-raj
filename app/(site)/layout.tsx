import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import WhatsAppFab from "@/components/layout/WhatsAppFab";
import { nav, site, CATEGORY_PAGES, whatsappLink } from "@/lib/content";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header
        nav={nav}
        phone={site.phone}
        cleanPhone={site.cleanPhone}
        whatsapp={whatsappLink()}
        topline={["Ashram: Rishikesh, Uttarakhand (Banks of Maa Ganga)", "Shri Vidya Diksha from Jagatguru Shankaracharya Swaroopananda Saraswati"]}
        mega={CATEGORY_PAGES.map((c) => ({ href: `/services/${c.slug}`, label: c.label, tagline: c.tagline, image: c.image }))}
      />
      <main id="main">{children}</main>
      <Footer />
      <WhatsAppFab href={whatsappLink()} />
    </>
  );
}
