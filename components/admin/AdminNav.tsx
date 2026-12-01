"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, CalendarCheck, CreditCard, Crown, FileText, Flame, GraduationCap, IndianRupee, Inbox, LayoutTemplate, LineChart, Package, Settings, ShieldCheck, ShoppingCart, Tag, Users, Quote, TrendingUp, Megaphone } from "lucide-react";

const ITEMS = [
  ["/admin", "Overview", BarChart3, null], ["/admin/bookings", "Consultations", CalendarCheck, "bookings"], ["/admin/rituals", "Pooja · Vastu · Diksha", Flame, "rituals"],
  ["/admin/reports", "Kundli reports", FileText, "reports"], ["/admin/orders", "Orders", ShoppingCart, "orders"], ["/admin/payments", "Payments & Refunds", CreditCard, "payments"],
  ["/admin/customers", "Customers (CRM)", Users, "customers"], ["/admin/enquiries", "Enquiries", Inbox, "enquiries"], ["/admin/memberships", "Memberships", Crown, "memberships"],
  ["/admin/academy", "Courses & students", GraduationCap, "academy"], ["/admin/inventory", "Products & Inventory", Package, "inventory"], ["/admin/pricing", "Pricing & currencies", IndianRupee, "pricing"],
  ["/admin/coupons", "Coupons & referrals", Tag, "coupons"], ["/admin/content", "Website content", LayoutTemplate, "cms"], ["/admin/testimonials", "Testimonials", Quote, "cms"], ["/admin/revenue", "Revenue", TrendingUp, "analytics"], ["/admin/analytics", "Analytics", LineChart, "analytics"], ["/admin/marketing", "Marketing", Megaphone, "marketing"],
  ["/admin/staff", "Staff & permissions", ShieldCheck, "staff"], ["/admin/settings", "System", Settings, "settings"],
] as const;

export default function AdminNav({ allowed }: { allowed: string[] }) {
  const p = usePathname();
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible lg:pb-0">
      {ITEMS.filter(([, , , m]) => !m || allowed.includes(m)).map(([href, label, Icon]) => {
        const active = href === "/admin" ? p === "/admin" : p.startsWith(href);
        return (
          <Link key={href} href={href} className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2 text-sm transition ${active ? "bg-gold/15 text-gold" : "text-lavender hover:bg-white/5 hover:text-ivory"}`}>
            <Icon className="h-4 w-4" />{label}
          </Link>
        );
      })}
    </nav>
  );
}
