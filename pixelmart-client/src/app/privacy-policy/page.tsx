import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <h1 className="section-title">Privacy Policy</h1>
      <p className="mt-2 text-sm text-ink-muted">Last updated: December 2026</p>
      <div className="mt-8 space-y-6 leading-relaxed text-ink-muted">
        <section>
          <h2 className="font-display text-xl font-semibold text-ink">What we collect</h2>
          <p className="mt-2">
            Account details you provide (name, email, profile photo), orders and payment confirmations
            processed by our payment gateway, reviews you write, and seller applications you submit.
            We never store full card numbers — payments are handled by SSLCommerz.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-semibold text-ink">How we use it</h2>
          <p className="mt-2">
            To run your account, deliver purchased downloads, verify payments, prevent fraud and abuse,
            and improve the marketplace. Account status (active/blocked) may be reviewed by admins to
            enforce platform rules.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-semibold text-ink">Private product files</h2>
          <p className="mt-2">
            Purchased files live in private storage. Download links are generated per buyer, expire
            quickly, and are only issued for paid orders. Only storage keys — never public URLs — are
            stored next to product records.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-semibold text-ink">Your choices</h2>
          <p className="mt-2">
            You can update your profile at any time from your dashboard. To request deletion of your
            personal data, contact us via the Contact page.
          </p>
        </section>
      </div>
    </article>
  );
}
