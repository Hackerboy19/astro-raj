import { CheckCircle2, CircleAlert } from "lucide-react";
import { AdminHeader, Table, Td } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { q, fmtDateTime } from "@/lib/admin/queries";
import { razorpayEnabled } from "@/lib/server/razorpay";
import { emailEnabled } from "@/lib/server/notify";
import { site } from "@/lib/content";

export const metadata = { title: "System & Roles" };

export default async function Settings() {
  const admin = await requireAdmin("settings");
  const role = admin.role;
  const dbCheck = await q(`select 1 as ok from consultation_bookings limit 1`);
  const audit = await q(`select * from admin_audit order by created_at desc limit 40`);
  const checks: [string, boolean, string][] = [
    ["Database (DATABASE_URL + migrations)", !dbCheck.error, dbCheck.error ?? "Connected"],
    ["Razorpay payments (RAZORPAY_KEY_ID / SECRET)", razorpayEnabled(), razorpayEnabled() ? "Live checkout enabled" : "Bookings are saved as requests; team shares payment links"],
    ["Razorpay webhook (RAZORPAY_WEBHOOK_SECRET)", Boolean(process.env.RAZORPAY_WEBHOOK_SECRET), "Confirms payments even if the customer closes the browser"],
    ["Email notifications (RESEND_API_KEY + NOTIFY_FROM)", emailEnabled(), `Admin copies go to ${process.env.NOTIFY_ADMIN_EMAIL || site.email}`],
    ["Staff role (STAFF_PASSWORD)", Boolean(process.env.STAFF_PASSWORD), "Staff can view and update statuses; refunds, pricing and coupons are owner-only"],
    ["Public site URL (NEXT_PUBLIC_SITE_URL)", Boolean(process.env.NEXT_PUBLIC_SITE_URL), process.env.NEXT_PUBLIC_SITE_URL ?? "Defaults to https://astroraj.org"],
  ];
  return (
    <>
      <AdminHeader title="System & roles" sub={`Signed in as ${role}.`} />
      <div className="grid gap-3 md:grid-cols-2">
        {checks.map(([label, ok, note]) => (
          <div key={label} className="card-cosmic flex gap-3 p-4">
            {ok ? <CheckCircle2 className="h-5 w-5 shrink-0 text-success" /> : <CircleAlert className="h-5 w-5 shrink-0 text-gold" />}
            <div><p className="text-sm font-semibold">{label}</p><p className="mt-0.5 text-xs text-lavender">{note}</p></div>
          </div>
        ))}
      </div>
      <h2 className="mb-3 mt-10 font-[family-name:var(--font-display)] text-2xl">Recent admin activity</h2>
      <Table head={["When", "Role", "Action", "Entity", "Reference"]} empty={!audit.rows.length}>
        {audit.rows.map((r) => (
          <tr key={String(r.id)}><Td className="text-xs">{fmtDateTime(r.created_at)}</Td><Td>{String(r.actor)}</Td><Td>{String(r.action)}</Td><Td>{String(r.entity)}</Td><Td className="font-mono text-xs">{String(r.entity_id ?? "")}</Td></tr>
        ))}
      </Table>
    </>
  );
}
