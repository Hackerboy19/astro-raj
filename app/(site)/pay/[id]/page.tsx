import type { Metadata } from "next";
import crypto from "node:crypto";
import { notFound } from "next/navigation";
import { db } from "@/lib/server/db";
import { getService } from "@/lib/content";
import { formatMoney } from "@/lib/currency";
import QuotePay from "@/components/revenue/QuotePay";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Complete your payment", robots: { index: false, follow: false } };

export default async function PayPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ t?: string }> }) {
  const [{ id }, { t }] = await Promise.all([params, searchParams]);
  const sql = db();
  if (!sql || !t) notFound();
  const [b] = await sql<{ id: string; service_slug: string; amount: string; currency: string; payment_status: string; status: string; pay_token: string | null; preferred_date: Date | null; mode: string }[]>`
    select id, service_slug, amount, currency, payment_status, status, pay_token, preferred_date, mode from service_bookings where id = ${id}`;
  if (!b?.pay_token || b.pay_token.length !== t.length || !crypto.timingSafeEqual(Buffer.from(b.pay_token), Buffer.from(t))) notFound();
  const svc = getService(b.service_slug);
  return (
    <section className="pb-24 pt-36">
      <div className="container-x max-w-xl">
        <p className="eyebrow">Secure payment</p>
        <h1 className="display-lg mt-3">{svc?.title ?? "Your booking"}</h1>
        <dl className="card-cosmic mt-8 divide-y divide-line text-sm">
          {[["Reference", b.id], ["Mode", b.mode === "online" ? "Online (live / recorded)" : "In person"], ["Preferred date", b.preferred_date ? new Date(b.preferred_date).toLocaleDateString("en-IN", { dateStyle: "medium" }) : "To be confirmed"], ["Amount", formatMoney(Number(b.amount), b.currency)]].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 px-5 py-3"><dt className="text-lavender">{k}</dt><dd className="text-right font-medium">{v}</dd></div>
          ))}
        </dl>
        <div className="mt-6">
          {b.payment_status === "paid" ? <p role="status" className="rounded-xl border border-success/40 bg-success/10 p-4 text-sm text-success">This booking is paid. Thank you — the team will share the schedule on WhatsApp.</p>
            : ["cancelled", "refunded"].includes(b.status) ? <p className="text-sm text-lavender">This booking is no longer awaiting payment.</p>
            : <QuotePay id={b.id} token={t} label={`Pay ${formatMoney(Number(b.amount), b.currency)}`} />}
        </div>
      </div>
    </section>
  );
}
