import Image from "next/image";
import { requireAdmin } from "@/lib/admin/auth";
import { AdminHeader, DbNotice, Table, Td } from "@/components/admin/ui";
import { OverrideForm } from "@/components/admin/AdminControls";
import { q } from "@/lib/admin/queries";
import { products, SHOP_CATEGORIES } from "@/lib/content";
import { inr } from "@/lib/format";

export const metadata = { title: "Products & Inventory" };

export default async function Inventory({ searchParams }: { searchParams: Promise<{ category?: string; q?: string }> }) {
  await requireAdmin("inventory");
  const sp = await searchParams;
  const { rows, error } = await q<{ slug: string; price: string | null; in_stock: boolean | null; stock_qty: number | null }>(`select slug, price, in_stock, stock_qty from product_overrides`);
  const ov = new Map(rows.map((r) => [r.slug, r]));
  const term = (sp.q ?? "").toLowerCase();
  const list = products.filter((p) => (!sp.category || p.category === sp.category) && (!term || p.name.toLowerCase().includes(term) || (p.sku ?? "").toLowerCase().includes(term)));
  return (
    <>
      <AdminHeader title="Products & inventory" sub={`${products.length} catalogue items. Price and stock overrides apply instantly to checkout.`}>
        <form className="flex gap-2">
          <select name="category" defaultValue={sp.category ?? ""} className="input py-2 text-xs"><option value="">All categories</option>{SHOP_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select>
          <input name="q" defaultValue={sp.q} placeholder="Name or SKU" className="input py-2 text-xs" />
          <button className="btn-ghost px-3 py-2 text-xs">Filter</button>
        </form>
      </AdminHeader>
      <DbNotice error={error} />
      <Table head={["Product", "SKU", "Category", "Catalogue price", "Live price / stock / quantity on hand"]} empty={!list.length}>
        {list.map((p) => {
          const o = ov.get(p.slug);
          return (
            <tr key={p.slug}>
              <Td><span className="flex items-center gap-3"><span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg"><Image src={p.images[0]} alt="" fill sizes="40px" className="object-cover" /></span><span className="max-w-[260px]">{p.name}</span></span></Td>
              <Td className="font-mono text-xs">{p.sku ?? "—"}</Td>
              <Td className="text-xs">{p.categoryLabel}</Td>
              <Td>{inr(p.price)}{p.originalPrice ? <><br /><s className="text-xs text-lavender">{inr(p.originalPrice)}</s></> : null}</Td>
              <Td><OverrideForm slug={p.slug} price={o?.price != null ? Number(o.price) : null} inStock={o?.in_stock ?? null} stockQty={o?.stock_qty ?? null} basePrice={p.price} baseInStock={p.inStock} /></Td>
            </tr>
          );
        })}
      </Table>
    </>
  );
}
