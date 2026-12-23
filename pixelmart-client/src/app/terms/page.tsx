import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms & Conditions" };

export default function TermsPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <h1 className="section-title">Terms &amp; Conditions</h1>
      <p className="mt-2 text-sm text-ink-muted">Last updated: December 2026</p>
      <div className="mt-8 space-y-6 leading-relaxed text-ink-muted">
        <section>
          <h2 className="font-display text-xl font-semibold text-ink">Accounts and roles</h2>
          <p className="mt-2">
            Anyone can register as a Buyer. Seller status is granted only after an admin approves a
            seller application, and Admin is never self-assigned. You are responsible for keeping your
            credentials secret; accounts that violate these terms may be blocked.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-semibold text-ink">Purchases and downloads</h2>
          <p className="mt-2">
            Paid orders entitle the purchasing account to download the product file. Payment is
            initiated and verified by our server through SSLCommerz; an order is only marked paid
            after gateway verification. Downloads must not be redistributed.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-semibold text-ink">Selling on PixelMart</h2>
          <p className="mt-2">
            Products stay in <strong>Pending</strong> until an admin approves them. PixelMart charges a
            10% platform commission on each successful sale; sellers keep 90%. Product files must be
            stored privately and must be yours to sell.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-semibold text-ink">Reviews</h2>
          <p className="mt-2">
            Only verified purchasers may review a product (once per product). Reviews that break the
            law or these terms may be removed by admins with a recorded moderation reason.
          </p>
        </section>
      </div>
    </article>
  );
}
