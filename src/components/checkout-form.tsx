"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useCart } from "@/components/cart-provider";
import { ProductMedia } from "@/components/product-visual";
import { formatInr, formatSize } from "@/lib/format";
import { INDIAN_STATES, PHONE_PATTERN, PINCODE_PATTERN } from "@/lib/india";
import { SITE } from "@/lib/site";

/**
 * Razorpay's checkout.js attaches a global constructor. Typed loosely on
 * purpose — the SDK is only loaded when live keys exist.
 */
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") return resolve(false);
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function CheckoutForm({ razorpayEnabled }: { razorpayEnabled: boolean }) {
  const router = useRouter();
  const { lines, hydrated, subtotalInr, clear, itemCount } = useCart();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const total = subtotalInr + SITE.shippingInr;

  if (!hydrated) {
    return (
      <p className="numeric py-20 text-center text-[0.8rem] uppercase tracking-[0.14em] text-ink-soft">
        Loading your order…
      </p>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-surface px-6 py-16 text-center">
        <h2 className="font-display text-[1.4rem] font-semibold text-ink">Your cart is empty.</h2>
        <Link href="/products" className="btn-primary mt-6">
          Pick a diffuser
        </Link>
      </div>
    );
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    const formData = new FormData(event.currentTarget);
    const field = (name: string) => String(formData.get(name) ?? "");

    const payload = {
      customerName: field("customerName"),
      phone: field("phone"),
      email: field("email"),
      addressLine1: field("addressLine1"),
      addressLine2: field("addressLine2"),
      city: field("city"),
      state: field("state"),
      pincode: field("pincode"),
      notes: field("notes"),
      // Only slug + quantity is sent. Prices are re-resolved server-side.
      lines: lines.map((line) => ({ slug: line.slug, quantity: line.quantity })),
    };

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(data.error ?? "We couldn't place that order. Please try again.");
        setSubmitting(false);
        return;
      }

      // ---------------------------------------------------------------
      // Live path: open the Razorpay modal, then verify the signature.
      // Runs only once RAZORPAY_KEY_ID / SECRET are configured.
      // ---------------------------------------------------------------
      if (data.razorpayOrderId && process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID) {
        const ready = await loadRazorpayScript();
        if (!ready || !window.Razorpay) {
          setError("Couldn't load the payment window. Your order is saved — we'll follow up.");
          setSubmitting(false);
          return;
        }

        const razorpay = new window.Razorpay({
          key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
          order_id: data.razorpayOrderId,
          amount: data.amountInr * 100,
          currency: "INR",
          name: SITE.name,
          description: `Order ${data.reference}`,
          prefill: {
            name: payload.customerName,
            email: payload.email,
            contact: payload.phone,
          },
          theme: { color: "#A9822E" },
          handler: async (result: Record<string, string>) => {
            await fetch("/api/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                orderId: data.orderId,
                razorpayOrderId: result.razorpay_order_id,
                razorpayPaymentId: result.razorpay_payment_id,
                signature: result.razorpay_signature,
              }),
            });
            clear();
            router.push(`/checkout/confirmation/${data.reference}`);
          },
          modal: {
            ondismiss: () => setSubmitting(false),
          },
        });
        razorpay.open();
        return;
      }

      // ---------------------------------------------------------------
      // Sandbox path: the order row exists, nothing was charged.
      // ---------------------------------------------------------------
      clear();
      router.push(`/checkout/confirmation/${data.reference}`);
    } catch {
      setError("Network problem. Check your connection and try again.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-8 lg:grid-cols-[1.25fr_0.75fr] lg:gap-12">
      <div>
        {!razorpayEnabled && (
          <div className="mb-7 rounded-xl border border-accent-deep/45 bg-accent-soft/50 p-4">
            <p className="numeric text-[0.7rem] uppercase tracking-[0.16em] text-[rgb(var(--c-on-accent-soft))]">
              Sandbox / test mode
            </p>
            <p className="mt-2 text-[0.9rem] leading-relaxed text-ink">
              No live payment keys are configured, so <strong>no money will be charged</strong> and
              no payment is being processed. Your order details are saved to the database and
              flagged as a test order so the team can follow up manually.
            </p>
          </div>
        )}

        <fieldset>
          <legend className="font-display text-[1.35rem] font-semibold text-ink">
            Where should it go?
          </legend>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="customerName" className="field-label">
                Full name
              </label>
              <input
                id="customerName"
                name="customerName"
                required
                maxLength={90}
                autoComplete="name"
                className="field"
              />
            </div>

            <div>
              <label htmlFor="phone" className="field-label">
                Phone (WhatsApp)
              </label>
              <input
                id="phone"
                name="phone"
                required
                type="tel"
                inputMode="tel"
                pattern={PHONE_PATTERN}
                autoComplete="tel"
                placeholder="98765 43210"
                className="field"
                aria-describedby="phone-hint"
              />
              <p id="phone-hint" className="mt-1.5 text-[0.75rem] text-ink-soft">
                We send dispatch updates here.
              </p>
            </div>

            <div>
              <label htmlFor="email" className="field-label">
                Email
              </label>
              <input
                id="email"
                name="email"
                required
                type="email"
                autoComplete="email"
                placeholder="you@college.edu"
                className="field"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="addressLine1" className="field-label">
                Address line 1
              </label>
              <input
                id="addressLine1"
                name="addressLine1"
                required
                maxLength={140}
                autoComplete="address-line1"
                placeholder="Room 214, Hostel B"
                className="field"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="addressLine2" className="field-label">
                Address line 2 <span className="normal-case tracking-normal">(optional)</span>
              </label>
              <input
                id="addressLine2"
                name="addressLine2"
                maxLength={140}
                autoComplete="address-line2"
                placeholder="Landmark, campus or society name"
                className="field"
              />
            </div>

            <div>
              <label htmlFor="city" className="field-label">
                City
              </label>
              <input
                id="city"
                name="city"
                required
                maxLength={60}
                autoComplete="address-level2"
                className="field"
              />
            </div>

            <div>
              <label htmlFor="state" className="field-label">
                State
              </label>
              <select id="state" name="state" required defaultValue="" className="field">
                <option value="" disabled>
                  Select a state
                </option>
                {INDIAN_STATES.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pincode" className="field-label">
                PIN code
              </label>
              <input
                id="pincode"
                name="pincode"
                required
                inputMode="numeric"
                pattern={PINCODE_PATTERN}
                maxLength={6}
                autoComplete="postal-code"
                placeholder="452001"
                className="field numeric"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="notes" className="field-label">
                Order notes <span className="normal-case tracking-normal">(optional)</span>
              </label>
              <textarea
                id="notes"
                name="notes"
                rows={3}
                maxLength={500}
                placeholder="Scent choices for the oil kit, gift wrap, delivery timing…"
                className="field resize-y"
              />
            </div>
          </div>
        </fieldset>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="card p-5 sm:p-6">
          <h2 className="font-display text-[1.3rem] font-semibold text-ink">
            Order summary <span className="numeric text-[0.9rem] text-ink-soft">({itemCount})</span>
          </h2>

          <ul className="mt-5 divide-y divide-line border-y border-line">
            {lines.map((line) => (
              <li key={line.slug} className="flex items-center gap-3 py-3">
                <div className="w-12 shrink-0">
                  <ProductMedia
                    slug={line.slug}
                    name={line.name}
                    images={line.images}
                    ratio="square"
                    showLabel={false}
                    rings={false}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[0.9rem] font-medium text-ink">{line.name}</p>
                  <p className="numeric text-[0.68rem] uppercase tracking-[0.12em] text-ink-soft">
                    {formatSize(line.sizeMl, line.kind)} · ×{line.quantity}
                  </p>
                </div>
                <p className="numeric shrink-0 text-[0.9rem] font-semibold text-ink">
                  {formatInr(line.priceInr * line.quantity)}
                </p>
              </li>
            ))}
          </ul>

          <dl className="mt-4 space-y-2.5 text-[0.9rem]">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">Subtotal</dt>
              <dd className="numeric text-ink">{formatInr(subtotalInr)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">Delivery</dt>
              <dd className="numeric text-ink">
                {SITE.shippingInr === 0 ? "Free" : formatInr(SITE.shippingInr)}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-t border-line pt-3">
              <dt className="font-display text-[1.1rem] font-semibold text-ink">Total</dt>
              <dd className="numeric text-[1.25rem] font-semibold text-ink">{formatInr(total)}</dd>
            </div>
          </dl>

          <button type="submit" className="btn-primary mt-6 w-full" disabled={submitting}>
            {submitting
              ? "Placing order…"
              : razorpayEnabled
                ? `Pay ${formatInr(total)}`
                : `Place test order — ${formatInr(total)}`}
          </button>

          <p role="alert" aria-live="assertive" className="mt-3 min-h-[1.1rem] text-[0.82rem] text-[rgb(var(--c-accent-deep))]">
            {error}
          </p>

          <p className="mt-1 text-center text-[0.76rem] leading-relaxed text-ink-soft">
            {razorpayEnabled
              ? "Payments processed by Razorpay. UPI, cards, netbanking."
              : "Test order. Nothing is charged and no payment is created."}
          </p>
        </div>
      </aside>
    </form>
  );
}
