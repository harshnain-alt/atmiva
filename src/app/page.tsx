import Link from "next/link";

import { CompareBlock } from "@/components/compare-block";
import { Hero } from "@/components/hero";
import { HowItWorks } from "@/components/how-it-works";
import { ProductCard } from "@/components/product-card";
import { WaitlistForm } from "@/components/waitlist-form";
import { SCENTS } from "@/lib/catalog";
import { getProducts } from "@/lib/products";
import { getWaitlistCount } from "@/lib/waitlist";
import { SITE } from "@/lib/site";

// Cached and refreshed in the background: this is the page an Instagram link
// lands on, so time-to-first-byte matters more than a perfectly fresh signup
// count. WaitlistForm re-fetches the real count from /api/waitlist (no-store)
// as soon as it mounts, so the number the visitor reads is always live.
export const revalidate = 300;

export default async function HomePage() {
  const products = await getProducts();
  const [waitlistCount] = await Promise.all([getWaitlistCount()]);

  const hero = products.find((p) => p.slug === "volcano-diffuser") ?? products[0];
  const diffusers = products.filter((p) => p.kind === "diffuser");
  const oilKit = products.find((p) => p.kind === "accessory");

  return (
    <>
      <Hero featured={hero} />

      {/* ---------------------------------------------------------------- */}
      {/* Problem framing                                                   */}
      {/* ---------------------------------------------------------------- */}
      <section className="border-b border-line bg-bg-alt/50">
        <div className="container-x grid gap-10 py-16 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 lg:py-20">
          <div>
            <p className="eyebrow">The problem</p>
            <h2 className="mt-3 text-display-md text-ink text-balance">
              You can&rsquo;t leave a flame burning in a room that isn&rsquo;t yours.
            </h2>
          </div>
          <div className="space-y-5 text-[1.0125rem] leading-relaxed text-ink-soft text-pretty">
            <p>
              A hostel room, a PG, a first rented flat — the walls are someone else&rsquo;s, the
              furniture is someone else&rsquo;s, and the room smells like whoever lived there
              before you. The obvious fix is a candle. The obvious problem with a candle is that
              you have to sit there and watch it, and half these buildings don&rsquo;t allow one at
              all.
            </p>
            <p>
              So people fall back on a spray. Which means a chemical mist hanging in a room you
              share with someone who didn&rsquo;t choose it, a can that&rsquo;s empty in three
              weeks, and the same ₹200 leaving your account every month for the rest of the year.
            </p>
            <p className="font-display text-[1.15rem] italic text-ink">
              There should be a third option: something you buy once, that runs on water, that
              nobody has to supervise.
            </p>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Comparison                                                        */}
      {/* ---------------------------------------------------------------- */}
      <section id="compare" className="scroll-mt-20 border-b border-line">
        <div className="container-x py-16 lg:py-20">
          <CompareBlock />
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Featured products                                                 */}
      {/* ---------------------------------------------------------------- */}
      <section id="shop" className="scroll-mt-20 border-b border-line bg-bg-alt/50">
        <div className="container-x py-16 lg:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">The range</p>
              <h2 className="mt-3 text-display-md text-ink text-balance">
                Four bodies. One way of working.
              </h2>
            </div>
            <Link href="/products" className="btn-outline px-5 py-2.5 text-[0.85rem]">
              See all, with filters
            </Link>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {diffusers.map((product) => (
              <ProductCard key={product.slug} product={product} />
            ))}
          </div>

          {oilKit && (
            <div className="mt-6 flex flex-col gap-5 rounded-2xl border border-line bg-surface p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
              <div className="max-w-xl">
                <p className="eyebrow">The refill</p>
                <h3 className="mt-2 font-display text-[1.4rem] font-semibold text-ink">
                  {oilKit.name} — three bottles, five scents to choose from
                </h3>
                <p className="mt-2 text-[0.95rem] leading-relaxed text-ink-soft">
                  {SCENTS.map((s) => s.name).join(" · ")}. Four to six drops per fill, which is
                  where the ₹30-a-refill running cost comes from.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-4">
                <span className="price-sticker text-[1rem]">₹{oilKit.priceInr}</span>
                <Link href={`/products/${oilKit.slug}`} className="btn-primary">
                  View the kit
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* How it works                                                      */}
      {/* ---------------------------------------------------------------- */}
      <section id="how-it-works" className="scroll-mt-20 border-b border-line">
        <div className="container-x py-16 lg:py-20">
          <HowItWorks />
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Brand story + pull quote                                          */}
      {/* ---------------------------------------------------------------- */}
      <section id="story" className="scroll-mt-20 border-b border-line bg-bg-alt/50">
        <div className="container-x grid gap-12 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-20">
          <div>
            <p className="eyebrow">Why we built it</p>
            <h2 className="mt-3 text-display-md text-ink text-balance">
              Built for the first room you pay for yourself.
            </h2>
            <div className="mt-6 space-y-5 text-[1.0125rem] leading-relaxed text-ink-soft text-pretty">
              <p>
                Atmiva started at a campus flea market stall, from a simple observation: the people
                buying the most scented candles were exactly the people least allowed to light
                them. Hostel wardens ban open flame. PG agreements ban open flame. Roommates,
                fairly, object to a chemical cloud.
              </p>
              <p>
                So we went the other way — ultrasonic mist, no heat, no propellant, a tank you fill
                from the same bottle of water you were already drinking. The hardware is the thing
                you buy once. After that the only recurring cost is oil, and a 10ml bottle lasts a
                long time at four drops a fill.
              </p>
              <p>
                We still sell most of what we make in person, at stalls, to people who pick it up
                first. This site exists so you can get one when we aren&rsquo;t standing in front
                of you.
              </p>
            </div>
          </div>

          {/* Founder pull quote — the brand's own words, not a customer review.
              No testimonials are shown anywhere until real ones exist. */}
          <figure className="relative self-start overflow-hidden rounded-2xl border border-line bg-surface p-7 shadow-lift sm:p-9">
            <div aria-hidden className="mist-rings absolute -right-8 -top-8 h-40 w-40" />
            <blockquote className="relative font-display text-[1.45rem] leading-snug text-ink sm:text-[1.65rem]">
              &ldquo;Every person at that stall asked the same question before anything else — is it
              safe to leave on? That question is the whole product.&rdquo;
            </blockquote>
            <figcaption className="numeric relative mt-6 text-[0.7rem] uppercase tracking-[0.16em] text-ink-soft">
              Atmiva, founding note
            </figcaption>
          </figure>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Waitlist                                                          */}
      {/* ---------------------------------------------------------------- */}
      <section id="waitlist" className="scroll-mt-20">
        <div className="container-x py-16 lg:py-20">
          <WaitlistForm
            initialCount={waitlistCount}
            options={products.map((p) => ({ slug: p.slug, name: p.name }))}
          />
        </div>
      </section>

      {/* Product + organisation structured data for rich results. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Organization",
            name: SITE.name,
            url: SITE.url,
            description: SITE.description,
            sameAs: [SITE.instagram],
          }),
        }}
      />
    </>
  );
}
