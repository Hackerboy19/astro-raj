"use client";
import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal } from "lucide-react";
import type { Product } from "@/lib/content";
import { ProductCard } from "@/components/cards/Cards";

type Cat = { id: string; label: string; count: number };
const SORTS = { featured: "Featured", "price-asc": "Price: low to high", "price-desc": "Price: high to low", name: "Name A–Z" } as const;

export default function ShopBrowser({ products, categories }: { products: Product[]; categories: Cat[] }) {
  const sp = useSearchParams();
  const router = useRouter();
  const cat = sp.get("category") ?? "all";
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [sort, setSort] = useState<keyof typeof SORTS>("featured");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [limit, setLimit] = useState(24);

  const setCat = (c: string) => {
    const p = new URLSearchParams(sp.toString());
    if (c === "all") p.delete("category"); else p.set("category", c);
    router.replace(`/shop${p.toString() ? `?${p}` : ""}`, { scroll: false });
    setLimit(24);
  };

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let l = products.filter((p) => (cat === "all" || p.category === cat || p.categories?.includes(cat)) && (!inStockOnly || p.inStock)
      && (!needle || `${p.name} ${p.shortDescription} ${p.categoryLabel} ${(p.suitableZodiac ?? []).join(" ")}`.toLowerCase().includes(needle)));
    l = [...l].sort((a, b) => sort === "price-asc" ? a.price - b.price : sort === "price-desc" ? b.price - a.price : sort === "name" ? a.name.localeCompare(b.name) : Number(!!b.featured) - Number(!!a.featured) || Number(b.inStock) - Number(a.inStock));
    return l;
  }, [products, cat, q, sort, inStockOnly]);

  return (
    <div>
      <div className="sticky top-[72px] z-30 -mx-5 mb-8 border-y border-gold/10 bg-midnight/90 px-5 py-4 backdrop-blur-xl sm:-mx-8 sm:px-8 lg:mx-0 lg:rounded-2xl lg:border lg:px-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div role="tablist" aria-label="Product categories" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:flex-1 [scrollbar-width:none]">
            <button role="tab" aria-selected={cat === "all"} onClick={() => setCat("all")} className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition ${cat === "all" ? "border-gold bg-gold text-midnight" : "border-gold/20 text-lavender hover:border-gold/50"}`}>All ({products.length})</button>
            {categories.map((c) => (
              <button key={c.id} role="tab" aria-selected={cat === c.id} onClick={() => setCat(c.id)} className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition ${cat === c.id ? "border-gold bg-gold text-midnight" : "border-gold/20 text-lavender hover:border-gold/50"}`}>{c.label} ({c.count})</button>
            ))}
          </div>
          <div className="flex gap-2">
            <label className="relative flex-1 lg:w-56">
              <span className="sr-only">Search products</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/70" />
              <input value={q} onChange={(e) => { setQ(e.target.value); setLimit(24); }} placeholder="Search gemstones, malas…" className="input py-2.5 pl-9" />
            </label>
            <label className="relative">
              <span className="sr-only">Sort</span>
              <SlidersHorizontal className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/70" />
              <select value={sort} onChange={(e) => setSort(e.target.value as keyof typeof SORTS)} className="input appearance-none py-2.5 pl-9 pr-4">
                {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
          </div>
        </div>
        <label className="mt-3 inline-flex items-center gap-2 text-xs text-lavender"><input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} className="accent-[#d8b978]" />In stock only</label>
      </div>

      <h2 className="sr-only">Products</h2>
      <p className="mb-5 text-sm text-lavender" aria-live="polite">{list.length} item{list.length === 1 ? "" : "s"}</p>
      {list.length === 0 ? (
        <div className="card-cosmic p-10 text-center text-lavender">No products match your search. Try another term or category.</div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
          {list.slice(0, limit).map((p) => <ProductCard key={p.slug} product={p} />)}
        </div>
      )}
      {list.length > limit && (
        <div className="mt-10 text-center"><button onClick={() => setLimit((l) => l + 24)} className="btn-ghost">Show more ({list.length - limit} remaining)</button></div>
      )}
    </div>
  );
}
