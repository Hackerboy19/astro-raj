"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, CalendarCheck, CreditCard, Flame, GraduationCap, Inbox, Package, Settings, ShoppingCart, Tag, Users } from "lucide-react";

const ITEMS = [
  ["/admin", "Overview", BarChart3], ["/admin/bookings", "Consultations", CalendarCheck], ["/admin/rituals", "Pooja · Vastu · Diksha", Flame],
  ["/admin/orders", "Orders", ShoppingCart], ["/admin/payments", "Payments & Refunds", CreditCard], ["/admin/customers", "Customers (CRM)", Users],
  ["/admin/enquiries", "Enquiries", Inbox], ["/admin/academy", "Academy", GraduationCap], ["/admin/inventory", "Products & Inventory", Package],
  ["/admin/coupons", "Coupons", Tag], ["/admin/settings", "System & Roles", Settings],
] as const;

export default function AdminNav() {
  const p = usePathname();
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible lg:pb-0">
      {ITEMS.map(([href, label, Icon]) => {
        const active = href === "/admin" ? p === "/admin" : p.startsWith(href);
        return (
          <Link key={href} href={href} className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${active ? "bg-gold/15 text-gold" : "text-lavender hover:bg-white/5 hover:text-ivory"}`}>
            <Icon className="h-4 w-4" />{label}
          </Link>
        );
      })}
    </nav>
  );
}
