import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import { cinzel, cormorant, manrope } from "./fonts";
import { CartProvider } from "@/lib/cart";
import { PriceProvider } from "@/lib/prices-client";
import MotionRoot from "@/components/motion/MotionRoot";
import { site } from "@/lib/content";
import { SITE_URL } from "@/lib/format";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Astro Raj | Vedic Astrology & Spiritual Guidance by Astrologer Rajat Thakur", template: "%s | Astro Raj – Astrologer Rajat Thakur" },
  description:
    "Personalized Vedic Astrology consultation, Kundli analysis, authentic online pujas, and certified gemstones by Astrologer Rajat Thakur in Rishikesh. 12+ years experience in Shri Vidya Upasana.",
  applicationName: "Astro Raj",
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: "Astro Raj", locale: "en_IN", images: [{ url: "/images/astrologer-rajat-study-portrait-framed.jpg", width: 896, height: 1080, alt: "Astrologer Rajat Thakur" }] },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: "#faf7f0", width: "device-width", initialScale: 1, viewportFit: "cover" };

const orgJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": ["Organization", "LocalBusiness"],
      "@id": `${SITE_URL}/#organization`,
      name: "Astro Raj",
      alternateName: "Astrologer Rajat Thakur",
      url: SITE_URL,
      logo: `${SITE_URL}/images/logo/logo-saffron.png`,
      image: `${SITE_URL}/images/astrologer-rajat-study-portrait-framed.jpg`,
      telephone: site.cleanPhone,
      email: site.email,
      address: { "@type": "PostalAddress", streetAddress: "Shisham Jhari, near Hemkund Sahib Gurudwara, Muni Ki Reti", addressLocality: "Rishikesh", addressRegion: "Uttarakhand", postalCode: "249137", addressCountry: "IN" },
      openingHours: "Mo-Su 09:00-20:00",
      priceRange: "₹₹",
    },
    { "@type": "Person", "@id": `${SITE_URL}/#rajat-thakur`, name: "Rajat Thakur", jobTitle: "Vedic Astrologer", worksFor: { "@id": `${SITE_URL}/#organization` } },
    { "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: SITE_URL, name: "Astro Raj", publisher: { "@id": `${SITE_URL}/#organization` } },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const ga = process.env.NEXT_PUBLIC_GA_ID || site.gaMeasurementId;
  return (
    <html lang="en-IN" suppressHydrationWarning className={`${cormorant.variable} ${manrope.variable} ${cinzel.variable}`}>
      <head>
        {/* Hide reveal targets before first paint only when JS runs; fail-safe un-hides after 3s */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var d=document.documentElement;if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){d.classList.add('js-motion');setTimeout(function(){if(!window.__revealReady)d.classList.remove('js-motion')},3000)}})();`,
          }}
        />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }} />
      </head>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-gold focus:px-4 focus:py-2 focus:text-midnight">Skip to content</a>
        <PriceProvider><CartProvider>{children}</CartProvider></PriceProvider>
        <MotionRoot />
        {ga && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} strategy="afterInteractive" />
            <Script id="ga" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${ga}');`}</Script>
          </>
        )}
      </body>
    </html>
  );
}
