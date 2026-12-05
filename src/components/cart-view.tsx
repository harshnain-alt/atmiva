"use client";

import Link from "next/link";
import { useState } from "react";

import { useCart } from "@/components/cart-provider";
import { ProductMedia } from "@/components/product-visual";
import { formatInr, formatSize } from "@/lib/format";
import { SITE } from "@/lib/site";

function QuantityStepper({
  value,
  onChange,
  label,
}: {
  value: number;
  onChange: (next: number) => void;
  label: string;
}) {
  return (
    <div className="inline-flex items-center rounded-full border border-line bg-surface">
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        aria-label={`Decrease quantity of ${label}`}
        className="flex h-9 w-9 items-center justify-center rounded-l-full text-ink-soft transition-colors hover:text-ink"
      >
        <span aria-hidden>&minus;</span>
      </button>
      <label className="sr-only" htmlFor={`qty-${label}`}>
        Quantity of {label}
      </label>
      <input
        id={`qty-${label}`}
        type="number"
        inputMode="numeric"
        min={1}
        max={20}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="numeric w-11 border-0 bg-transparent p-0 text-center text-[0.9rem] text-ink focus:outline-none focus:ring-0 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
      />
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        aria-label={`Increase quantity of ${label}`}
        className="flex h-9 w-9 items-center justify-center rounded-r-full text-ink-soft transition-colors hover:text-ink"
      >
        <span aria-hidden>+</span>
      </button>
    </div>
  );
}

function PromoField() {
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        // TODO: wire to a Promotion model + /api/promo once discount codes exist.
        // Deliberately inert for now rather than faking a discount.
        setMessage(
          code.trim()
            ? "Promo codes aren't live yet — this is a placeholder field."
            : "Enter a code first.",
        );
      }}
      className="mt-5 border-t border-line pt-5"
    >
      <label htmlFor="promo" className="field-label">
        Promo code
      </label>
      <div className="flex gap-2">
        <input
          id="promo"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          placeholder="FLEA10"
          autoComplete="off"
          className="field numeric uppercase"
        />
        <button type="submit" className="btn-outline shrink-0 px-4 py-2 text-[0.8rem]">
          Apply
        </button>
      </div>
      <p aria-live="polite" className="mt-2 min-h-[1.1rem] text-[0.78rem] text-ink-soft">
        {message}
      </p>
    </form>
  );
}

export function CartView() {
  const { lines, hydrated, subtotalInr, setQuantity, remove, itemCount } = useCart();

  if (!hydrated) {
    return (
      <p className="numeric py-20 text-center text-[0.8rem] uppercase tracking-[0.14em] text-ink-soft">
        Loading your cart…
      </p>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-surface px-6 py-16 text-center">
        <h2 className="font-display text-[1.5rem] font-semibold text-ink">Nothing in here yet.</h2>
        <p className="mx-auto mt-3 max-w-sm text-[0.95rem] leading-relaxed text-ink-soft">
          Four diffusers from ₹749, and a ₹249 oil kit that makes any of them smell like something.
        </p>
        <Link href="/products" className="btn-primary mt-7">
          Browse the range
        </Link>
      </div>
    );
  }

  const total = subtotalInr + SITE.shippingInr;

  return (
    <div className="grid gap-8 lg:grid-cols-[1.35fr_0.65fr] lg:gap-12">
      <div>
        <ul className="divide-y divide-line border-y border-line">
          {lines.map((line) => (
            <li key={line.slug} className="flex gap-4 py-5">
              <Link href={`/products/${line.slug}`} className="w-20 shrink-0 sm:w-24">
                <ProductMedia
                  slug={line.slug}
                  name={line.name}
                  images={line.images}
                  ratio="square"
                  showLabel={false}
                  rings={false}
                />
              </Link>

              <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <h2 className="font-display text-[1.1rem] font-semibold leading-tight text-ink">
                    <Link href={`/products/${line.slug}`}>{line.name}</Link>
                  </h2>
                  <p className="numeric mt-1 text-[0.7rem] uppercase tracking-[0.14em] text-ink-soft">
                    {formatSize(line.sizeMl, line.kind)} · {formatInr(line.priceInr)} each
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <QuantityStepper
                      value={line.quantity}
                      label={line.name}
                      onChange={(next) => setQuantity(line.slug, next)}
                    />
                    <button
                      type="button"
                      onClick={() => remove(line.slug)}
                      className="text-[0.8rem] text-ink-soft underline underline-offset-4 hover:text-ink"
                    >
                      Remove
                    </button>
                  </div>
                </div>

                <p className="numeric shrink-0 text-[1.05rem] font-semibold text-ink">
                  {formatInr(line.priceInr * line.quantity)}
                </p>
              </div>
            </li>
          ))}
        </ul>

        <Link href="/products" className="mt-6 inline-block text-[0.88rem] text-ink-soft underline underline-offset-4 hover:text-ink">
          Keep shopping
        </Link>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="card p-5 sm:p-6">
          <h2 className="font-display text-[1.3rem] font-semibold text-ink">Summary</h2>

          <dl className="mt-5 space-y-3 text-[0.95rem]">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">
                Subtotal <span className="numeric">({itemCount})</span>
              </dt>
              <dd className="numeric font-medium text-ink">{formatInr(subtotalInr)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">Delivery</dt>
              <dd className="numeric font-medium text-ink">
                {SITE.shippingInr === 0 ? "Free" : formatInr(SITE.shippingInr)}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-t border-line pt-3">
              <dt className="font-display text-[1.1rem] font-semibold text-ink">Total</dt>
              <dd className="numeric text-[1.25rem] font-semibold text-ink">{formatInr(total)}</dd>
            </div>
          </dl>

          <PromoField />

          <Link href="/checkout" className="btn-primary mt-5 w-full">
            Checkout
          </Link>

          <p className="mt-3 text-center text-[0.78rem] leading-relaxed text-ink-soft">
            Sandbox mode — your order is recorded, no payment is taken yet.
          </p>
        </div>
      </aside>
    </div>
  );
}
