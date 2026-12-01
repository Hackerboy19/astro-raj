/**
 * Content layer — every business fact on the site comes from data/live/*.json,
 * which is imported verbatim from the previous astroraj.org (scripts/sync-live.mjs).
 * Nothing here is invented: no prices, figures, testimonials or products.
 */
import settingsJson from "@/data/live/settings.json";
import navJson from "@/data/live/nav.json";
import pricingJson from "@/data/live/consultation-pricing.json";
import packagesJson from "@/data/live/consultation-packages.json";
import categoriesJson from "@/data/live/service-categories.json";
import servicesJson from "@/data/live/services.json";
import productsJson from "@/data/live/products.json";
import coursesJson from "@/data/live/courses.json";
import faqsJson from "@/data/live/faqs.json";
import testimonialsJson from "@/data/live/testimonials.json";
import pagesJson from "@/data/live/pages.json";

export type PricingTier = {
  id: string;
  durationMinutes: 15 | 30;
  type: "audio" | "video";
  urgency: "normal" | "urgent";
  turnaroundDays: string;
  price: number;
  originalPrice: number;
};
export type ConsultationPackage = {
  id: string; mode: "audio" | "video"; title: string; tagline: string; idealFor: string;
  normalPrice: number; normalTurnaround: string; urgentPrice: number; urgentTurnaround: string;
  features: string[]; popular?: boolean;
};
export type FAQ = { id?: string; question: string; answer: string; category?: string };
export type Service = {
  id: string; slug: string; categoryId: CategoryId; subCategory?: string; title: string;
  shortDescription: string; fullDescription: string; image: string; priceStartingFrom: number;
  featured?: boolean; pricingTiers?: PricingTier[] | null; offlineAvailable?: boolean; onlineAvailable?: boolean;
  benefits?: string[]; inclusions?: string[]; processSteps?: { title: string; description: string }[]; faqs?: FAQ[];
};
export type CategoryId = "astrology" | "vastu" | "puja" | "mantra-diksha" | "ayurveda" | "gemstones";
export type Product = {
  id: string; slug: string; name: string; category: string; categoryLabel: string; categories?: string[];
  price: number; originalPrice?: number; shortDescription: string; description: string; images: string[];
  inStock: boolean; sku?: string; featured?: boolean; certified?: boolean; certificationAuthority?: string;
  suitableZodiac?: string[]; spiritualBenefits?: string[]; specifications?: Record<string, string>; origin?: string;
};
export type Course = {
  id: string; slug: string; title: string; shortDescription: string; fullDescription: string; image: string;
  price: number; originalPrice: number; category: string; categoryLabel: string; level: string; duration: string;
  mode: string; language: string; rating: number; reviewsCount: number; studentsEnrolled: number; featured?: boolean;
  certificateProvided?: boolean; batchStartDate?: string; learningOutcomes: string[]; features: string[];
  targetAudience: string[]; curriculum: { id: string; title: string; duration?: string; lessons: string[] }[]; faqs?: FAQ[];
};
export type Testimonial = { quote: string; name: string; location: string; service: string; date: string; verified: boolean };

export const site = settingsJson as typeof settingsJson;
export const nav = navJson as { label: string; href: string; submenu?: { label: string; href: string; description: string }[] }[];
export const pricingMatrix = pricingJson as PricingTier[];
export const consultationPackages = packagesJson as ConsultationPackage[];
export const faqs = faqsJson as FAQ[];
export const testimonials = testimonialsJson as Testimonial[];
export const pages = pagesJson as Record<string, { title: string; description: string; text: string }>;

/**
 * The import from the original site lost some non-ASCII characters (₹, ’, non-breaking spaces became "?").
 * Restore only the unambiguous cases at display time; the source JSON is left untouched.
 */
const fixText = (t: string) => t
  .replace(/(^|[\s(])\?(?=\d)/g, "$1₹")          // "advance of ?12,000" → ₹12,000
  .replace(/([a-z])\?s\b/g, "$1’s")               // "God?s" → God’s
  .replace(/([a-zA-Z:,.])\?(?=[A-Z(])/g, "$1 ");    // "Kashi?Rudraksha" / "Disclaimer:?For" → space
const repair = <T>(v: T): T =>
  typeof v === "string" ? (fixText(v) as T)
  : Array.isArray(v) ? (v.map(repair) as T)
  : v && typeof v === "object" ? (Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === "slug" || k === "images" || k === "image" ? x : repair(x)])) as T)
  : v;

export const services = repair(servicesJson as unknown as Service[]);
export const products = repair(productsJson as unknown as Product[]);
export const courses = repair(coursesJson as unknown as Course[]);

/** Category landing pages keep their original URLs. */
export const CATEGORY_PAGES: { slug: string; id: CategoryId; label: string; navLabel: string; blurb: string; image: string; tagline: string }[] = [
  { slug: "astrology-consultation", id: "astrology", label: "Astrology Consultation", navLabel: "Vedic Astrology", tagline: "Career • Marriage • Kundli • Life Path", blurb: "Direct 1-on-1 consultation with Rajat Thakur. Thorough examination of Janma Kundli, Navamsha, and current Mahadasha for practical clarity without fear.", image: "/images/vedic-janam-kundli.jpg" },
  { slug: "vastu-consultation", id: "vastu", label: "Vastu Shastra Consultation", navLabel: "Vastu Shastra", tagline: "Homes • Offices • Factories • Non-Demolition", blurb: "Scientific & Vedic spatial energy alignment for residential and commercial premises. Balance the 16 zones and 5 elements without breaking walls.", image: "/images/services/vastu-consultation.jpg" },
  { slug: "online-puja", id: "puja", label: "Pooja Services & Havans", navLabel: "Pooja & Havans", tagline: "Shri Vidya • Baglamukhi • Vastu • Havans", blurb: "Traditional Vedic havans conducted on the banks of Maa Ganga in Rishikesh with personalized Gotra Sankalp. Join online live or attend in-person.", image: "/images/services/pooja-services-havans.jpg" },
  { slug: "mantra-diksha", id: "mantra-diksha", label: "Mantra Diksha & Sadhana", navLabel: "Mantra Diksha", tagline: "Dash Mahavidya • Bhairav • Shiv • Ganesh", blurb: "Sacred Gurumukhi initiation under the Shankaracharya tradition. Receive authentic Beej Mantras, Nyasa Vidhi, and daily sadhana disciplines.", image: "/images/services/swarnakarshan-bhairav.jpg" },
  { slug: "ayurveda", id: "ayurveda", label: "Ayurveda Consultation", navLabel: "Ayurveda", tagline: "Nadi Pariksha • Dosha Balance • Herbs", blurb: "Integrate ancient Vedic health wisdom, Dinacharya, and classical Dhanvantari herbal formulations to revitalize bodily vitality and calm the mind.", image: "/images/services/vedic-lifestyle-ayurveda-wellness.jpg" },
  { slug: "gemstones", id: "gemstones", label: "Certified Vedic Gemstones", navLabel: "Gemstones", tagline: "Planetary Recommendation & Energization", blurb: "100% natural, unheated, laboratory-tested gemstones prescribed strictly according to your Lagna and Yogakaraka planetary rulers.", image: "/images/services/gemstone-consultation-natural-gems.jpg" },
];

export const categoryBySlug = (slug: string) => CATEGORY_PAGES.find((c) => c.slug === slug);
export const categoryById = (id: string) => CATEGORY_PAGES.find((c) => c.id === id);
export const servicesInCategory = (id: CategoryId) => services.filter((s) => s.categoryId === id);
export const getService = (slug: string) => services.find((s) => s.slug === slug);
export const getProduct = (slug: string) => products.find((p) => p.slug === slug);
export const getCourse = (slug: string) => courses.find((c) => c.slug === slug);
export const getTier = (id: string) => pricingMatrix.find((t) => t.id === id);

/** Services booked through the consultation engine (they carry the audio/video × duration × urgency matrix). */
export const isConsultationService = (s: Service) => Array.isArray(s.pricingTiers) && s.pricingTiers.length > 0;
/** Rituals & on-site services are booked with a Sankalp / site form at their published "starting from" price. */
export const isRitualService = (s: Service) => s.categoryId === "puja";

/** Shop categories in the order the live store used. */
export const SHOP_CATEGORIES = (() => {
  const seen = new Map<string, { id: string; label: string; count: number }>();
  for (const p of products) {
    const c = seen.get(p.category) ?? { id: p.category, label: p.categoryLabel, count: 0 };
    c.count++;
    seen.set(p.category, c);
  }
  const order = ["gemstones", "rudraksha", "yantra", "mala", "spiritual", "ayurveda", "diwali-items"];
  return [...seen.values()].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
})();

/** Verified figures exactly as published on the live site. */
export const STATS = [
  { value: site.experienceYears, suffix: "+", label: "Years Vedic Experience", sub: "Shri Vidya & Parashari Jyotish" },
  { value: 10000, suffix: "+", label: "Consultations Completed", sub: "India & 35+ Countries Worldwide" },
  { value: 200000, suffix: "+", label: "Kundlis Analyzed", sub: "Deep Dasha & Chart Scrutiny" },
  { value: 100, suffix: "%", label: "Personalized Guidance", sub: "Audio & HD Video Sessions" },
] as const;

export const whatsappLink = (message: string = site.whatsappMessage) =>
  `https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent(message)}`;

/** Client-approved service naming used in navigation, cards and footer (URLs unchanged). */
export const SERVICE_NAMES: Record<CategoryId, string> = {
  astrology: "Astrology & Kundli Consultation", vastu: "Vastu Consultation", puja: "Pooja & Havans",
  "mantra-diksha": "Mantra Diksha & Sadhana", ayurveda: "Ayurveda Consultation", gemstones: "Certified Vedic Gemstones",
};
