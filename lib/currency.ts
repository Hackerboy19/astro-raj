/** Client-safe currency helpers. Which currencies are actually offered is decided on the server (SUPPORTED_CURRENCIES). */
export const CURRENCY_COOKIE = "ar_ccy";

/** Currencies Razorpay can charge (international payments must be enabled on the merchant account). */
export const KNOWN_CURRENCIES: Record<string, { label: string; locale: string }> = {
  INR: { label: "Indian Rupee", locale: "en-IN" },
  USD: { label: "US Dollar", locale: "en-US" },
  EUR: { label: "Euro", locale: "en-IE" },
  GBP: { label: "British Pound", locale: "en-GB" },
  AED: { label: "UAE Dirham", locale: "en-AE" },
  AUD: { label: "Australian Dollar", locale: "en-AU" },
  CAD: { label: "Canadian Dollar", locale: "en-CA" },
  SGD: { label: "Singapore Dollar", locale: "en-SG" },
};

const EURO = ["AT", "BE", "CY", "DE", "EE", "ES", "FI", "FR", "GR", "HR", "IE", "IT", "LT", "LU", "LV", "MT", "NL", "PT", "SI", "SK"];
const BY_COUNTRY: Record<string, string> = { IN: "INR", US: "USD", GB: "GBP", AE: "AED", AU: "AUD", CA: "CAD", SG: "SGD", ...Object.fromEntries(EURO.map((c) => [c, "EUR"])) };

/** Default currency for a visitor's country, limited to what the business supports. */
export function currencyForCountry(country: string | null | undefined, supported: string[]) {
  const c = (country ?? "").toUpperCase();
  const pick = BY_COUNTRY[c];
  if (pick && supported.includes(pick)) return pick;
  if (c && c !== "IN" && supported.includes("USD")) return "USD";
  return "INR";
}

export function formatMoney(amount: number, currency = "INR") {
  const loc = KNOWN_CURRENCIES[currency]?.locale ?? "en-IN";
  return new Intl.NumberFormat(loc, { style: "currency", currency, maximumFractionDigits: amount % 1 === 0 ? 0 : 2 }).format(amount);
}
