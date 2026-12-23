import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export const metadata = { title: "Unauthorized" };

export default function Unauthorized() {
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center px-4 py-28 text-center">
      <ShieldAlert className="h-10 w-10 text-accent-strong" />
      <h1 className="section-title mt-4">You can&apos;t access this page</h1>
      <p className="section-sub mt-3">Your account doesn&apos;t have the role needed for this area.</p>
      <Link href="/" className="btn-primary mt-8">Back to home</Link>
    </section>
  );
}
