import { requireAdmin, MODULES } from "@/lib/admin/auth";
import { AdminHeader, Badge, DbNotice } from "@/components/admin/ui";
import { StaffForm } from "@/components/admin/AdminForms";
import { q, fmtDateTime } from "@/lib/admin/queries";

export const metadata = { title: "Staff & permissions" };

export default async function Staff() {
  await requireAdmin("staff");
  const { rows, error } = await q<{ id: number; email: string; name: string; role: string; permissions: string[]; active: boolean; last_login_at: Date | null }>(`select id, email, name, role, permissions, active, last_login_at from staff_users order by created_at`);
  return (
    <>
      <AdminHeader title="Staff & permissions" sub="Each team member signs in with their own email and password. Owners have full access; managers default to everything except staff & system; staff see only ticked modules. The owner master password (ADMIN_PASSWORD) always works." />
      <DbNotice error={error} />
      <div className="card-cosmic mb-6 p-5"><p className="mb-3 text-sm font-semibold">Add team member</p><StaffForm modules={MODULES} /></div>
      <div className="space-y-3">
        {rows.map((u) => (
          <details key={u.id} className="card-cosmic p-5">
            <summary className="cursor-pointer text-sm"><strong>{u.name}</strong> · {u.email} · {u.role} · <Badge v={u.active ? "active" : "disabled"} /> <span className="text-xs text-lavender">last login {fmtDateTime(u.last_login_at)}</span></summary>
            <div className="mt-4"><StaffForm modules={MODULES} user={{ ...u, id: Number(u.id) }} /></div>
          </details>
        ))}
      </div>
    </>
  );
}
