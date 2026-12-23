"use client";

import { useState } from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import { toast } from "sonner";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      toast.error("Please fill in all fields");
      return;
    }
    try {
      const api = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
      const res = await fetch(`${api}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, message }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.message ?? "Could not send message");
      toast.success("Thanks! We usually reply within one business day.");
      setName("");
      setEmail("");
      setMessage("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send message");
    }
  }

  const inputCls =
    "w-full rounded-[var(--radius-btn)] border border-line bg-card px-3 py-2.5 text-sm outline-none focus:border-ink";

  return (
    <article className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-accent-strong">Contact</p>
      <h1 className="section-title mt-2">Talk to the PixelMart team</h1>

      <div className="mt-10 grid gap-8 md:grid-cols-[1fr_1.4fr]">
        <ul className="space-y-4 text-sm text-ink-muted">
          <li className="flex items-center gap-3">
            <Mail size={16} /> support@pixelmart.example
          </li>
          <li className="flex items-center gap-3">
            <Phone size={16} /> +880 1XXX-XXXXXX
          </li>
          <li className="flex items-center gap-3">
            <MapPin size={16} /> Dhaka, Bangladesh
          </li>
          <li className="leading-relaxed">
            Buyers: include your order ID for faster help. Creators: tell us about your catalogue and
            we will reply with next steps for selling.
          </li>
        </ul>

        <form onSubmit={onSubmit} className="space-y-4 rounded-[var(--radius-card)] border border-line bg-card p-6">
          <div>
            <label className="mb-1 block text-sm font-medium" htmlFor="c-name">Name</label>
            <input id="c-name" className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium" htmlFor="c-email">Email</label>
            <input id="c-email" type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium" htmlFor="c-msg">Message</label>
            <textarea id="c-msg" rows={5} className={inputCls} value={message} onChange={(e) => setMessage(e.target.value)} />
          </div>
          <button type="submit" className="btn-primary w-full sm:w-auto">Send message</button>
        </form>
      </div>
    </article>
  );
}
