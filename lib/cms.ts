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
      description: "Personalized Vedic Astrology consultation, Kundli analysis, authentic online pujas, and certified gemstones by Astrologer Rajat Thakur in Rishikesh. Rooted in the Shri Vidya tradition." } },
  { key: "invoice", label: "Invoice & tax settings", help: "Seller details printed on invoices. GST is applied ONLY when enabled with a GSTIN and the rate your accountant has approved; otherwise a payment receipt without tax is issued.",
    schema: z.object({ legalName: str(120), address: str(300), gstin: z.string().trim().max(15).default(""), gstEnabled: z.boolean(), gstRatePercent: z.number().min(0).max(28), pricesIncludeTax: z.boolean(), placeOfSupply: z.string().trim().max(60).default("Uttarakhand") }).nullable(),
    default: { legalName: "Astro Raj (Astrologer Rajat Thakur)", address: "Shisham Jhari, near Hemkund Sahib Gurudwara, Muni Ki Reti, Rishikesh, Uttarakhand 249137, India", gstin: "", gstEnabled: false, gstRatePercent: 18, pricesIncludeTax: true, placeOfSupply: "Uttarakhand" } },
  { key: "followUpOffer", label: "Follow-up consultation offer", help: "Optional email a set number of days after a consultation is marked completed, sent only to customers who opted in to emails. It invites a follow-up booking at the published prices — no discount is implied.",
    schema: z.object({ enabled: z.boolean(), daysAfter: z.number().int().min(1).max(60), message: str(400) }).nullable(),
    default: { enabled: false, daysAfter: 7, message: "If you would like to revisit your questions or follow up on the guidance from your session, Astrologer Rajat Thakur is available for a follow-up consultation." } },
  { key: "memberContent", label: "Members-only content", help: "Shown in the account dashboard to customers with an active, paid membership only.",
    schema: z.object({ title: str(120), body: z.string().trim().max(4000), links: z.array(z.object({ label: str(80), href: z.string().trim().url().max(400) })).max(20) }).nullable(),
    default: { title: "Member resources", body: "", links: [] } },
] as const;

export type CmsKey = (typeof CMS_KEYS)[number]["key"];
export type CmsValue<K extends CmsKey> = Extract<(typeof CMS_KEYS)[number], { key: K }>["default"];
