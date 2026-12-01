import { z } from "zod";

const phone = z.string().trim().regex(/^\+?[0-9 ()-]{7,20}$/, "Enter a valid phone number with country code");
const name = z.string().trim().min(2, "Please enter your full name").max(80);
const email = z.string().trim().toLowerCase().email("Enter a valid email address").max(120);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date");
const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a time");

export const placeSchema = z.object({
  label: z.string().max(160), latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180), timezone: z.string().max(60),
});

export const contactFields = {
  name, email, phone, country: z.string().trim().max(60).optional().default(""),
  // Optional, unticked-by-default marketing consent (separate from the required terms consent)
  marketingEmail: z.boolean().optional().default(false),
  marketingWhatsapp: z.boolean().optional().default(false),
};

export const consultationBookingSchema = z.object({
  serviceSlug: z.string().max(80),
  currency: z.string().length(3).toUpperCase().optional(),
  mode: z.enum(["online", "offline"]),
  callType: z.enum(["audio", "video"]).optional(),
  duration: z.union([z.literal(15), z.literal(30)]).optional(),
  urgency: z.enum(["normal", "urgent"]).optional(),
  slotDate: isoDate,
  slotTime: hhmm,
  userTimezone: z.string().max(60).optional(),
  birthDate: isoDate,
  birthTime: hhmm.optional().or(z.literal("")),
  birthTimeUnsure: z.boolean().default(false),
  birthPlace: placeSchema,
  query: z.string().trim().min(10, "Please describe your question in a few words").max(2000),
  ...contactFields,
  consent: z.literal(true, { message: "Please accept the terms to continue" }),
}).superRefine((v, ctx) => {
  if (v.mode === "online" && (!v.callType || !v.duration || !v.urgency)) ctx.addIssue({ code: "custom", message: "Choose call type, duration and urgency", path: ["callType"] });
  if (!v.birthTimeUnsure && !v.birthTime) ctx.addIssue({ code: "custom", message: "Enter your birth time or tick 'not sure'", path: ["birthTime"] });
});
export type ConsultationBookingInput = z.infer<typeof consultationBookingSchema>;

export const serviceBookingSchema = z.object({
  serviceSlug: z.string().max(80),
  mode: z.enum(["online", "offline"]),
  preferredDate: isoDate.optional().or(z.literal("")),
  gotra: z.string().trim().max(60).optional(),
  sankalpNames: z.string().trim().max(400).optional(),
  intention: z.string().trim().max(1000).optional(),
  propertyType: z.string().trim().max(60).optional(),
  propertyCity: z.string().trim().max(80).optional(),
  propertySize: z.string().trim().max(60).optional(),
  notes: z.string().trim().max(1500).optional(),
  ...contactFields,
  consent: z.literal(true, { message: "Please accept the terms to continue" }),
});
export type ServiceBookingInput = z.infer<typeof serviceBookingSchema>;

export const addressSchema = z.object({
  line1: z.string().trim().min(4, "Enter your address").max(160),
  line2: z.string().trim().max(160).optional().default(""),
  city: z.string().trim().min(2, "Enter city").max(80),
  state: z.string().trim().min(2, "Enter state / region").max(80),
  postalCode: z.string().trim().min(3, "Enter postal code").max(12),
  country: z.string().trim().min(2).max(60),
});

export const orderSchema = z.object({
  items: z.array(z.object({ kind: z.enum(["product", "course"]), slug: z.string().max(140), qty: z.number().int().min(1).max(10) })).min(1).max(40),
  name, email, phone,
  marketingEmail: z.boolean().optional().default(false),
  marketingWhatsapp: z.boolean().optional().default(false),
  address: addressSchema.optional(),
  currency: z.string().length(3).toUpperCase().optional(),
  coupon: z.string().trim().toUpperCase().max(30).optional().or(z.literal("")),
  notes: z.string().trim().max(800).optional(),
  consent: z.literal(true, { message: "Please accept the terms to continue" }),
});
export type OrderInput = z.infer<typeof orderSchema>;

export const enquirySchema = z.object({
  type: z.enum(["contact", "kundli", "callback"]),
  name, email: email.optional().or(z.literal("")), phone: phone.optional().or(z.literal("")),
  subject: z.string().trim().max(140).optional(),
  message: z.string().trim().min(5, "Please write a short message").max(3000),
  website: z.string().max(0).optional(), // honeypot
}).refine((v) => v.email || v.phone, { message: "Share an email or phone so we can reply", path: ["email"] });

export const verifySchema = z.object({
  entity: z.enum(["consultation", "service", "order", "report", "membership"]),
  id: z.string().max(40),
  razorpay_order_id: z.string().max(60),
  razorpay_payment_id: z.string().max(60),
  razorpay_signature: z.string().max(200),
});

export const fieldErrors = (e: z.ZodError) => {
  const out: Record<string, string> = {};
  for (const i of e.issues) { const k = String(i.path[0] ?? "form"); if (!out[k]) out[k] = i.message; }
  return out;
};

export const birthSchema = z.object({
  name: z.string().trim().min(2, "Enter the name").max(80),
  date: isoDate, time: hhmm.optional().or(z.literal("")), unsure: z.boolean().default(false),
  place: placeSchema.extend({ label: z.string().max(160) }),
}).refine((b) => b.unsure || !!b.time, { message: "Enter birth time or tick 'not sure'", path: ["time"] });

export const reportOrderSchema = z.object({
  code: z.string().max(40), currency: z.string().length(3).toUpperCase().optional(),
  birth: birthSchema, partner: birthSchema.optional().nullable(), questions: z.string().trim().max(2000).optional(),
  ...contactFields, consent: z.literal(true, { message: "Please accept the terms to continue" }),
});

export const membershipSchema = z.object({
  plan: z.string().max(40), currency: z.string().length(3).toUpperCase().optional(),
  ...contactFields, consent: z.literal(true, { message: "Please accept the terms to continue" }),
});
