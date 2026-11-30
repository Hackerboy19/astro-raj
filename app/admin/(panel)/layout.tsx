import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { LogoutButton } from "@/components/admin/AdminControls";
import AdminNav from "@/components/admin/AdminNav";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Astro Raj Admin" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div className="min-h-screen bg-midnight lg:grid lg:grid-cols-[250px_1fr]">
      <aside className="border-b border-gold/10 bg-cosmic lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between p-5">
          <Link href="/admin"><Image src="/images/logo/logo-saffron.png" alt="Astro Raj" width={1056} height={260} className="h-8 w-auto" /></Link>
          <span className="chip text-[10px] uppercase" title={admin.email ?? ""}>{admin.role}</span>
        </div>
        <AdminNav allowed={[...admin.perms]} />
        <div className="hidden border-t border-gold/10 p-5 lg:block"><LogoutButton /><Link href="/" className="ml-4 text-xs text-lavender hover:text-gold">View site ↗</Link></div>
      </aside>
      <div className="min-w-0 p-5 sm:p-8">{children}</div>
    </div>
  );
}
