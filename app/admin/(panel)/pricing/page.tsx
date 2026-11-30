import { requireAdmin } from "@/lib/admin/auth";
import { AdminHeader, DbNotice } from "@/components/admin/ui";
import { PriceEditor } from "@/components/admin/AdminForms";
import { q } from "@/lib/admin/queries";
import { catalogPrice, supportedCurrencies } from "@/lib/server/prices";
import { courses, pricingMatrix, products, services } from "@/lib/content";

export const metadata = { title: "Pricing & currencies" };

export default async function Pricing({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdmin("pricing");
  const term = ((await searchParams).q ?? "").toLowerCase();
  const currencies = supportedCurrencies();
  const { rows, error } = await q<{ key: string; currency: string; amount: string; compare_at: string | null; active: boolean }>(`select * from price_list`);
  const reports = await q<{ code: string; name: string }>(`select code, name from report_types where code <> 'free-kundli' order by sort`);
  const plans = await q<{ code: string; name: string }>(`select code, name from membership_plans order by sort`);
  const cur = (k: string) => Object.fromEntries(rows.filter((r) => r.key === k).map((r) => [r.currency, { amount: Number(r.amount), compareAt: r.compare_at == null ? null : Number(r.compare_at), active: r.active }]));
  const groups: [string, string, { key: string; label: string }[]][] = [
    ["consult", "Consultations (audio / video × duration × urgency)", pricingMatrix.map((t) => ({ key: `consult:${t.id}`, label: `${t.type} · ${t.durationMinutes} min · ${t.urgency}` }))],
    ["reports", "Kundli reports", reports.rows.map((r) => ({ key: `report:${r.code}`, label: r.name }))],
    ["memberships", "Membership plans", plans.rows.map((p) => ({ key: `membership:${p.code}`, label: p.name }))],
    ["courses", "Courses", courses.map((c) => ({ key: `course:${c.slug}`, label: c.title }))],
    ["services", "Services (\"starting from\")", services.map((s) => ({ key: `service:${s.slug}`, label: s.title }))],
    ["products", "Products", products.filter((p) => !term || p.name.toLowerCase().includes(term)).map((p) => ({ key: `product:${p.slug}`, label: p.name }))],
  ];
  return (
    <>
      <AdminHeader title="Pricing & currencies" sub={`Enabled currencies: ${currencies.join(", ")} (SUPPORTED_CURRENCIES). INR left blank uses the published price; other currencies are offered only for items priced here — never auto-converted.`}>
        <form><input name="q" defaultValue={term} placeholder="Filter products…" className="input py-2 text-xs" /></form>
      </AdminHeader>
      <DbNotice error={error} />
      <div className="space-y-8">
        {groups.map(([id, title, items]) => (
          <section key={id} id={id} className="scroll-mt-6">
            <h2 className="mb-3 font-[family-name:var(--font-display)] text-2xl">{title}</h2>
            {items.length === 0 ? <p className="text-sm text-lavender">Nothing to price yet.</p> : (
              <div className="divide-y divide-gold/10 rounded-2xl border border-gold/15">
                {items.map((it) => (
                  <div key={it.key} className="grid gap-3 p-4 lg:grid-cols-[260px_1fr] lg:items-center">
                    <p className="text-sm">{it.label}<br /><span className="font-mono text-[10px] text-lavender">{it.key}</span></p>
                    <PriceEditor k={it.key} currencies={currencies} current={cur(it.key)} catalogInr={catalogPrice(it.key)?.amount ?? null} />
                  </div>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
    </>
  );
}
