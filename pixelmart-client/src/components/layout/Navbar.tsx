"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import Logo from "./Logo";

// TODO (Phase 1): replace with Better Auth session + role from useSession()
type SessionUser = { name: string; role: "admin" | "seller" | "buyer" } | null;
const user: SessionUser = null;

const links = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Explore Products" },
  { href: "/become-a-seller", label: "Become a Seller" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);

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
          {user ? (
            <>
              <Link href={`/dashboard/${user.role}`} className="btn-outline text-sm">
                Dashboard
              </Link>
              <button className="btn-primary text-sm">Logout</button>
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
          </ul>
          <div className="flex gap-3">
            <Link href="/login" className="btn-outline flex-1 text-center text-sm">
              Login
            </Link>
            <Link href="/register" className="btn-primary flex-1 text-center text-sm">
              Register
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
