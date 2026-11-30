import { z } from "zod";

/**
 * Editable website content (Admin → Website content). Each key has a schema and a default that mirrors the
 * current published copy, so the site renders identically until the owner edits it. `null` resets to default.
 */
const str = (max: number) => z.string().trim().min(1).max(max);
export const CMS_KEYS = [
  { key: "announcement", label: "Announcement bar", help: "Short message shown above the header on every page. Leave text empty to hide.",
    schema: z.object({ text: z.string().trim().max(140), href: z.string().trim().max(200).optional().default("") }).nullable(),
    default: { text: "", href: "" } },
  { key: "hero", label: "Homepage hero", help: "Eyebrow, headline and introduction shown at the top of the homepage.",
    schema: z.object({ eyebrow: str(90), headline: str(140), highlight: str(60), lead: str(400) }).nullable(),
    default: { eyebrow: "Authentic Vedic Astrology & Shri Vidya Parampara", headline: "Find Clarity in Your Career, Relationships & Life Through", highlight: "Vedic Astrology",
      lead: "Personalized Vedic Astrology, Kundli Analysis, Sacred Pujas & Spiritual Guidance by Astrologer Rajat Thakur. Compassionate, non-fear-based insights from the banks of holy Maa Ganga in Rishikesh." } },
  { key: "consultationNote", label: "Consultation selector note", help: "Reassurance line under the homepage consultation selector.",
    schema: z.string().trim().max(240).nullable(),
    default: "Rajat Thakur personally studies your Janma Kundli, Navamsha and current Mahadasha before every session. Reschedule up to 24 hours before your slot." },
  { key: "shippingInfo", label: "Shipping information", help: "Shown on product pages and at checkout.",
    schema: z.object({ domestic: str(300), international: str(300) }).nullable(),
    default: { domestic: "Consecrated articles are energized in Rishikesh before dispatch. Tracking details are shared once your order ships.",
      international: "We ship worldwide. International courier charges are confirmed for your address before payment, and customs duties are payable by the recipient." } },
  { key: "referralProgram", label: "Referral programme", help: "When enabled, signed-in customers can create a personal referral code giving friends this discount.",
    schema: z.object({ enabled: z.boolean(), percent: z.number().min(1).max(50), appliesTo: z.enum(["all", "products", "courses"]) }).nullable(),
    default: { enabled: false, percent: 10, appliesTo: "all" } },
  { key: "homeSeo", label: "Homepage SEO", help: "Title and meta description for the homepage.",
    schema: z.object({ title: str(70), description: str(170) }).nullable(),
    default: { title: "Astro Raj | Vedic Astrology & Spiritual Guidance by Astrologer Rajat Thakur",
      description: "Personalized Vedic Astrology consultation, Kundli analysis, authentic online pujas, and certified gemstones by Astrologer Rajat Thakur in Rishikesh. 12+ years experience in Shri Vidya Upasana." } },
] as const;

export type CmsKey = (typeof CMS_KEYS)[number]["key"];
export type CmsValue<K extends CmsKey> = Extract<(typeof CMS_KEYS)[number], { key: K }>["default"];
