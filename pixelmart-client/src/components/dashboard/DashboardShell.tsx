"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, ShoppingBag, Star, Heart, User, PlusCircle, Package, TrendingUp,
  Wallet, MessageSquare, Users, Store, CreditCard, Receipt, ShieldCheck, Ticket, Crown,
} from "lucide-react";

export type Role = "buyer" | "seller" | "admin";

const NAV: Record<Role, { href: string; label: string; icon: React.ReactNode }[]> = {
  buyer: [
    { href: "/dashboard/buyer", label: "Overview", icon: <LayoutDashboard size={17} /> },
    { href: "/dashboard/buyer/purchases", label: "My Purchases", icon: <ShoppingBag size={17} /> },
    { href: "/dashboard/buyer/reviews", label: "My Reviews", icon: <Star size={17} /> },
    { href: "/dashboard/buyer/wishlist", label: "Wishlist", icon: <Heart size={17} /> },
    { href: "/dashboard/buyer/profile", label: "Profile", icon: <User size={17} /> },
  ],
  seller: [
    { href: "/dashboard/seller", label: "Overview", icon: <LayoutDashboard size={17} /> },
    { href: "/dashboard/seller/products/add", label: "Add Product", icon: <PlusCircle size={17} /> },
    { href: "/dashboard/seller/products", label: "My Products", icon: <Package size={17} /> },
    { href: "/dashboard/seller/sales", label: "Sales", icon: <TrendingUp size={17} /> },
    { href: "/dashboard/seller/earnings", label: "Earnings", icon: <Wallet size={17} /> },
    { href: "/dashboard/seller/reviews", label: "Reviews", icon: <MessageSquare size={17} /> },
    { href: "/dashboard/seller/profile", label: "Seller Profile", icon: <User size={17} /> },
  ],
  admin: [
    { href: "/dashboard/admin", label: "Overview", icon: <LayoutDashboard size={17} /> },
    { href: "/dashboard/admin/users", label: "Users", icon: <Users size={17} /> },
    { href: "/dashboard/admin/sellers", label: "Seller Applications", icon: <Store size={17} /> },
    { href: "/dashboard/admin/products", label: "Products", icon: <Package size={17} /> },
    { href: "/dashboard/admin/orders", label: "Orders", icon: <Receipt size={17} /> },
    { href: "/dashboard/admin/payments", label: "Payments", icon: <CreditCard size={17} /> },
    { href: "/dashboard/admin/reviews", label: "Reviews", icon: <MessageSquare size={17} /> },
    { href: "/dashboard/admin/coupons", label: "Coupons", icon: <Ticket size={17} /> },
  ],
};

export default function DashboardShell({
  role,
  user,
  children,
}: {
  role: Role;
  user: { name: string; email: string; image?: string | null };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const links = NAV[role];
  // Longest-prefix match wins so nested routes (e.g. products/add) highlight only one item.
  const activeHref = links
    .filter((l) => (l.href === `/dashboard/${role}` ? pathname === l.href : pathname.startsWith(l.href)))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
  const isActive = (href: string) => href === activeHref;

  return (
    <div className="mx-auto grid max-w-7xl gap-0 px-0 sm:px-6 md:grid-cols-[240px_1fr] md:gap-8 md:py-8">
      <aside className="border-b border-line bg-card md:rounded-[var(--radius-card)] md:border md:self-start">
        <div className="flex items-center gap-3 px-4 py-4 md:border-b md:border-line">
          {user.image ? (
            <Image src={user.image} alt="" width={40} height={40} unoptimized className="h-10 w-10 rounded-full border border-line object-cover" />
          ) : (
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent font-display text-lg font-semibold">
              {user.name.charAt(0).toUpperCase()}
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs text-ink-muted">{user.email}</p>
          </div>
          <span className="ml-auto inline-flex items-center gap-1 rounded-full border border-ink bg-accent-soft px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide md:ml-0">
            <Crown size={11} /> {role}
          </span>
        </div>

        <nav className="flex gap-1 overflow-x-auto px-3 py-3 md:flex-col md:overflow-visible md:px-2">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                isActive(l.href) ? "bg-ink text-paper" : "text-ink-muted hover:bg-paper-2 hover:text-ink"
              }`}
            >
              {l.icon} {l.label}
            </Link>
          ))}
        </nav>

        <p className="hidden items-center gap-2 px-4 pb-4 text-xs text-ink-muted md:flex">
          <ShieldCheck size={13} /> {role === "admin" ? "Full platform access" : role === "seller" ? "Your store data only" : "Your purchases only"}
        </p>
      </aside>

      <section className="min-w-0 px-4 py-6 sm:px-0 md:py-0">{children}</section>
    </div>
  );
}
