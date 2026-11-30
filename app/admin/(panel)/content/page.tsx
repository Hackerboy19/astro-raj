import { requireAdmin } from "@/lib/admin/auth";
import { AdminHeader, DbNotice } from "@/components/admin/ui";
import { CmsEditor } from "@/components/admin/AdminForms";
import { q } from "@/lib/admin/queries";
import { CMS_KEYS } from "@/lib/cms";

export const metadata = { title: "Website content" };

export default async function Content() {
  await requireAdmin("cms");
  const { rows, error } = await q<{ key: string; value: unknown; updated_at: Date }>(`select key, value, updated_at from site_content`);
  return (
    <>
      <AdminHeader title="Website content" sub="Edits publish immediately across the site. Business catalogue (services, products, courses) is managed in Pricing / Inventory." />
      <DbNotice error={error} />
      <div className="grid gap-5 xl:grid-cols-2">
        {CMS_KEYS.map((k) => {
          const row = rows.find((r) => r.key === k.key);
          return (
            <section key={k.key} className="card-cosmic p-5">
              <h2 className="font-[family-name:var(--font-display)] text-2xl">{k.label}</h2>
              <p className="mb-4 text-xs text-lavender">{k.help}{row ? ` · edited ${new Date(row.updated_at).toLocaleDateString("en-IN")}` : " · showing default"}</p>
              <CmsEditor k={k.key} value={row?.value ?? k.default} defaults={k.default} />
            </section>
          );
        })}
      </div>
    </>
  );
}
