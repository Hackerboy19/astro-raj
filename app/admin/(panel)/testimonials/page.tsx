import { requireAdmin } from "@/lib/admin/auth";
import { AdminHeader, DbNotice } from "@/components/admin/ui";
import { TestimonialForm, TestimonialImport } from "@/components/admin/AdminForms";
import { q } from "@/lib/admin/queries";
import { testimonials as siteSeed } from "@/lib/content";

export const metadata = { title: "Testimonials" };

type Row = { id: number; name: string; location: string; service: string; quote: string; date_label: string; published: boolean; sort: number };

export default async function Testimonials() {
  await requireAdmin("cms");
  const { rows, error } = await q<Row>(`select id, name, location, service, quote, date_label, published, sort from testimonials order by sort, id`);
  return (
    <>
      <AdminHeader title="Testimonials" sub="Only publish testimonials the client has approved, with the person's consent. No ratings are shown on the site." />
      <DbNotice error={error} />
      {!error && rows.length === 0 && (
        <section className="card-cosmic mb-6 p-5">
          <p className="mb-3 text-sm text-lavender">The site is currently showing the {siteSeed.length} testimonials carried over from the original website. Import them to edit, hide or reorder them here.</p>
          <TestimonialImport />
        </section>
      )}
      <section className="card-cosmic mb-6 p-5">
        <h2 className="mb-3 font-[family-name:var(--font-display)] text-2xl">Add a testimonial</h2>
        <TestimonialForm />
      </section>
      <div className="space-y-4">
        {rows.map((t) => (
          <section key={t.id} className={`card-cosmic p-5 ${t.published ? "" : "opacity-70"}`}>
            <p className="mb-3 text-xs uppercase tracking-[0.14em] text-lavender">{t.published ? "Published" : "Hidden"} · #{t.id}</p>
            <TestimonialForm t={t} />
          </section>
        ))}
      </div>
    </>
  );
}
