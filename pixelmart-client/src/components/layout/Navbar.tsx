"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X, ShoppingCart } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Logo from "./Logo";
import { useSession, signOut } from "@/lib/auth-client";
import { getCartIds, cartEvent, clearCart } from "@/lib/cart";
import { invalidateWishlist } from "@/lib/wishlist";

const baseLinks = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Explore Products" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const user = session?.user ?? null;
  const role = (user as { role?: string } | null)?.role ?? "buyer";
  const links = [
    ...baseLinks,
    ...(role === "buyer" ? [{ href: "/become-a-seller", label: "Become a Seller" }] : []),
  ];
  const dashboardHref = "/dashboard"; // server redirect resolves the fresh role each time
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    const update = () => setCartCount(getCartIds().length);
    update();
    window.addEventListener(cartEvent, update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener(cartEvent, update);
      window.removeEventListener("storage", update);
    };
  }, []);

  async function handleLogout() {
    await signOut();
    clearCart(); // don't leak this buyer's cart to the next user on this browser
    invalidateWishlist();
    setOpen(false);
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Logo />

        <ul className="hidden items-center gap-8 md:flex">
          {links.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className="text-sm font-medium text-ink-muted transition-colors hover:text-ink"
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-3 md:flex">
          <Link href="/cart" aria-label="Cart" className="relative rounded-lg border border-line bg-card p-2 hover:bg-paper-2">
            <ShoppingCart size={17} />
            {cartCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold">
                {cartCount}
              </span>
            )}
          </Link>
          {isPending ? (
            <span className="h-9 w-28" aria-hidden />
          ) : user ? (
            <>
              {user.image && (
                <Image src={user.image} alt={user.name} width={32} height={32} className="h-8 w-8 rounded-full border border-line object-cover" unoptimized />
              )}
              <Link href={dashboardHref} className="btn-outline text-sm">
                Dashboard
              </Link>
              <button onClick={handleLogout} className="btn-primary text-sm">Logout</button>
            </>
          ) : (
            <>
              <Link href="/login" className="btn-outline text-sm">
                Login
              </Link>
              <Link href="/register" className="btn-primary text-sm">
                Register
              </Link>
            </>
          )}
        </div>

        <button
          className="md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
          aria-expanded={open}
        >
          {open ? <X /> : <Menu />}
        </button>
      </nav>

      {open && (
        <div className="border-t border-line bg-paper px-4 pb-5 md:hidden">
          <ul className="flex flex-col gap-1 py-3">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm font-medium hover:bg-paper-2"
                >
                  {l.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/cart" onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-medium hover:bg-paper-2">
                Cart{cartCount > 0 ? ` (${cartCount})` : ""}
              </Link>
            </li>
          </ul>
          <div className="flex gap-3">
            {user ? (
              <>
                <Link href={dashboardHref} onClick={() => setOpen(false)} className="btn-outline flex-1 text-center text-sm">
                  Dashboard
                </Link>
                <button onClick={handleLogout} className="btn-primary flex-1 text-sm">Logout</button>
              </>
            ) : (
              <>
                <Link href="/login" onClick={() => setOpen(false)} className="btn-outline flex-1 text-center text-sm">
                  Login
                </Link>
                <Link href="/register" onClick={() => setOpen(false)} className="btn-primary flex-1 text-center text-sm">
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
