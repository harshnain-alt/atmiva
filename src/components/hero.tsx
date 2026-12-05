import Link from "next/link";

import { ProductMedia } from "@/components/product-visual";
import type { ProductView } from "@/lib/products";

/**
 * Home hero. The mist-ring motif sits behind the product art rather than
 * behind the headline, so the first thing a visitor arriving from an Instagram
 * link sees is the object itself.
 */
export function Hero({ featured }: { featured: ProductView }) {
  return (
    <section className="relative overflow-hidden border-b border-line">
      <div aria-hidden className="mist-veil pointer-events-none absolute inset-x-0 -top-24 h-[38rem]" />

      <div className="container-x relative grid items-center gap-10 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-24">
        <div className="animate-fade-up">
          <p className="eyebrow">Flameless · Cordless · Made in India</p>

          <h1 className="mt-5 text-display-xl text-ink text-balance">
            Stop renting
            <br />
            <span className="italic text-accent-deep">a smell.</span>
          </h1>

          <p className="mt-6 max-w-xl text-[1.0625rem] leading-relaxed text-ink-soft text-pretty sm:text-[1.125rem]">
            Atmiva makes cordless water-mist diffusers for rooms you don&rsquo;t own. Water, a few
            drops of oil, hours of scent — no flame to watch, no can to run out, no fumes in a
            shared room.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/products" className="btn-primary">
              Shop the diffusers
            </Link>
            <Link href="#compare" className="btn-outline">
              Why not a candle?
            </Link>
          </div>

          {/* Three mono stats, apothecary-label style. */}
          <dl className="mt-10 grid max-w-lg grid-cols-3 gap-px overflow-hidden rounded-xl border border-line bg-line">
            {[
              { value: "₹749", label: "Starting price" },
              { value: "₹30", label: "Per oil refill" },
              { value: "0", label: "Open flames" },
            ].map((stat) => (
              <div key={stat.label} className="bg-surface px-3 py-4 text-center sm:px-4">
                <dt className="sr-only">{stat.label}</dt>
                <dd>
                  <span className="numeric block text-[1.35rem] font-semibold leading-none text-ink sm:text-[1.6rem]">
                    {stat.value}
                  </span>
                  <span className="numeric mt-2 block text-[0.625rem] uppercase tracking-[0.14em] text-ink-soft">
                    {stat.label}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="relative">
          <div aria-hidden className="mist-rings absolute -inset-6 sm:-inset-10" />
          {/* HERO IMAGERY SLOT — 4:5 portrait. Drop the final hero photograph in
              as the first entry of this product's `images` array in
              src/lib/catalog.ts and it replaces the placeholder automatically. */}
          <ProductMedia
            slug={featured.slug}
            name={featured.name}
            images={featured.images}
            ratio="portrait"
            priority
            rings={false}
            className="relative mx-auto max-w-md shadow-lift"
          />
          <div className="relative mx-auto mt-4 flex max-w-md items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3">
            <div>
              <p className="font-display text-[1.05rem] font-semibold text-ink">{featured.name}</p>
              <p className="numeric text-[0.7rem] uppercase tracking-[0.14em] text-ink-soft">
                {featured.sizeMl}ml · ultrasonic mist
              </p>
            </div>
            <Link href={`/products/${featured.slug}`} className="price-sticker shrink-0">
              ₹{featured.priceInr}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
