import Link from "next/link";
import { Mail, Phone, MapPin } from "lucide-react";
import Logo from "./Logo";

// X (new logo) - lucide has no X brand mark, so inline SVG.
function XLogo(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

const quick = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Explore Products" },
  { href: "/become-a-seller", label: "Become a Seller" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export default function Footer() {
  return (
    <footer className="border-t border-line bg-paper-2">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-1">
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink-muted">
            A marketplace where independent creators sell templates, UI kits, source code,
            graphics and e-books - and buyers download them securely.
          </p>
        </div>

        <div>
          <h3 className="font-display text-base font-semibold">Quick links</h3>
          <ul className="mt-4 space-y-2 text-sm text-ink-muted">
            {quick.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="hover:text-ink">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="font-display text-base font-semibold">Legal</h3>
          <ul className="mt-4 space-y-2 text-sm text-ink-muted">
            <li>
              <Link href="/privacy-policy" className="hover:text-ink">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="hover:text-ink">
                Terms &amp; Conditions
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-base font-semibold">Contact</h3>
          <ul className="mt-4 space-y-2 text-sm text-ink-muted">
            {/* TODO: replace placeholders with real contact details */}
            <li className="flex items-center gap-2">
              <Mail size={15} /> support@pixelmart.example
            </li>
            <li className="flex items-center gap-2">
              <Phone size={15} /> +880 1XXX-XXXXXX
            </li>
            <li className="flex items-center gap-2">
              <MapPin size={15} /> Dhaka, Bangladesh
            </li>
          </ul>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <a
              href="https://x.com"
              aria-label="PixelMart on X"
              className="rounded-lg border border-line p-2 hover:bg-paper"
            >
              <XLogo className="h-4 w-4" />
            </a>
            {[
              { href: "https://github.com", label: "GitHub" },
              { href: "https://www.linkedin.com", label: "LinkedIn" },
              { href: "https://www.facebook.com", label: "Facebook" },
            ].map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noreferrer"
                aria-label={`PixelMart on ${s.label}`}
                className="rounded-lg border border-line px-2.5 py-1.5 text-xs font-medium hover:bg-paper"
              >
                {s.label}
              </a>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-line py-5 text-center text-xs text-ink-muted">
        &copy; {new Date().getFullYear()} PixelMart. All rights reserved.
      </div>
    </footer>
  );
}
