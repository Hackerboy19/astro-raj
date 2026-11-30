import { requireAdmin } from "@/lib/admin/auth";
import { AdminHeader, Badge, DbNotice, Table, Td } from "@/components/admin/ui";
import { PromptAction } from "@/components/admin/AdminControls";
import { q, fmtDateTime } from "@/lib/admin/queries";

export const metadata = { title: "Enquiries" };

export default async function Enquiries() {
  await requireAdmin("enquiries");
  const { rows, error } = await q(`select * from enquiries order by (status = 'new') desc, created_at desc limit 300`);
  return (
    <>
      <AdminHeader title="Enquiries" sub="Messages from the contact form." />
      <DbNotice error={error} />
      <Table head={["Received", "From", "Subject", "Message", "Status", ""]} empty={!rows.length}>
        {rows.map((r) => (
          <tr key={String(r.id)}>
            <Td className="whitespace-nowrap text-xs">{fmtDateTime(r.created_at)}</Td>
            <Td>{String(r.name)}<br /><span className="text-xs text-lavender">{String(r.email ?? "")}<br />{String(r.phone ?? "")}</span></Td>
            <Td className="text-xs">{String(r.subject ?? r.type)}</Td>
            <Td className="max-w-[360px] whitespace-pre-wrap text-xs text-lavender">{String(r.message ?? "")}</Td>
            <Td><Badge v={String(r.status)} /></Td>
            <Td><div className="flex flex-col gap-1">
              {r.status !== "in_progress" && <PromptAction label="In progress" body={{ action: "enquiry", id: Number(r.id), status: "in_progress" }} />}
              {r.status !== "resolved" && <PromptAction label="Resolve" body={{ action: "enquiry", id: Number(r.id), status: "resolved" }} />}
              {r.status !== "spam" && <PromptAction label="Spam" body={{ action: "enquiry", id: Number(r.id), status: "spam" }} />}
            </div></Td>
          </tr>
        ))}
      </Table>
    </>
  );
}
