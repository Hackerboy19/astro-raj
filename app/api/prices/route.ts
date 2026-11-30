import { NextResponse } from "next/server";
import { CURRENCY_COOKIE, KNOWN_CURRENCIES } from "@/lib/currency";
import { countryFromRequest, currencyFromRequest, priceMap, supportedCurrencies } from "@/lib/server/prices";

/** GET → { currency, supported, country, prices } for the visitor. POST { currency } → switch currency (cookie). */
export async function GET(req: Request) {
  const asked = new URL(req.url).searchParams.get("currency")?.toUpperCase();
  const supported = supportedCurrencies();
  const currency = asked && supported.includes(asked) ? asked : currencyFromRequest(req);
  const prices = await priceMap(currency);
  return NextResponse.json(
    { currency, supported: supported.map((c) => ({ code: c, label: KNOWN_CURRENCIES[c].label })), country: countryFromRequest(req), prices },
    { headers: { "Cache-Control": "private, max-age=60" } },
  );
}

export async function POST(req: Request) {
  const { currency } = (await req.json().catch(() => ({}))) as { currency?: string };
  const code = (currency ?? "").toUpperCase();
  if (!supportedCurrencies().includes(code)) return NextResponse.json({ error: "Currency not supported" }, { status: 400 });
  const res = NextResponse.json({ ok: true, currency: code });
  res.cookies.set(CURRENCY_COOKIE, code, { path: "/", maxAge: 60 * 60 * 24 * 180, sameSite: "lax" });
  return res;
}
