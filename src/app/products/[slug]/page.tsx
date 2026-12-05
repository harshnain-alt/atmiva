import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AddToCartButton } from "@/components/add-to-cart-button";
import { CompareBlock } from "@/components/compare-block";
import { ProductCard } from "@/components/product-card";
import { ProductGallery } from "@/components/product-gallery";
import { ProductMedia } from "@/components/product-visual";
import { OIL_KIT_SLUG, SCENTS } from "@/lib/catalog";
import { formatInr, formatSize } from "@/lib/format";
import { getProductBySlug, getProducts } from "@/lib/products";
import { SITE } from "@/lib/site";

export const revalidate = 300;

// Prerender the five real SKUs at build time; any other slug still renders on
// demand and 404s if it isn't in the catalogue.
export async function generateStaticParams() {
  const products = await getProducts();
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const product = await getProductBySlug(params.slug);
  if (!product) return { title: "Product not found" };

  const description = `${product.tagline} ${formatSize(product.sizeMl, product.kind)}, ${formatInr(
    product.priceInr,
  )}. Flameless, cordless, refillable.`;

  return {
    title: product.name,
    description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      type: "website",
      title: `${product.name} — ${formatInr(product.priceInr)}`,
      description,
      url: `/products/${product.slug}`,
    },
  };
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const product = await getProductBySlug(params.slug);
  if (!product) notFound();

  const all = await getProducts();
  const oilKit = all.find((p) => p.slug === OIL_KIT_SLUG);
  const related = all.filter((p) => p.slug !== product.slug && p.kind === product.kind).slice(0, 3);
  const isAccessory = product.kind === "accessory";

  return (
    <>
      <div className="container-x pt-6">
        <nav aria-label="Breadcrumb" className="numeric text-[0.7rem] uppercase tracking-[0.14em] text-ink-soft">
          <Link href="/products" className="hover:text-ink">
            Shop
          </Link>
          <span aria-hidden> / </span>
          <span className="text-ink">{product.name}</span>
        </nav>
      </div>

      <section className="container-x grid gap-10 py-8 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16 lg:py-12">
        <ProductGallery slug={product.slug} name={product.name} images={product.images} />

        <div>
          <p className="eyebrow">{isAccessory ? "Refill" : "Diffuser"}</p>
          <h1 className="mt-3 text-display-lg text-ink text-balance">{product.name}</h1>
          <p className="mt-3 font-display text-[1.2rem] italic text-accent-deep">{product.tagline}</p>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <span className="numeric text-[2rem] font-semibold leading-none text-ink">
              {formatInr(product.priceInr)}
            </span>
            <span className="numeric rounded-full border border-line bg-bg-alt px-3 py-1 text-[0.7rem] uppercase tracking-[0.14em] text-ink-soft">
              {formatSize(product.sizeMl, product.kind)}
            </span>
            <span className="numeric text-[0.7rem] uppercase tracking-[0.14em] text-ink-soft">
              {SITE.freeShippingNote}
            </span>
          </div>

          <div className="mt-7">
            <AddToCartButton product={product} label={`Add to cart — ${formatInr(product.priceInr)}`} />
          </div>

          <p className="mt-4 text-[0.85rem] text-ink-soft">
            Checkout runs in sandbox mode until live payment keys are added. Nothing is charged.
          </p>

          <div className="mt-8 rule" />

          <div className="mt-8">
            <h2 className="eyebrow">What it is</h2>
            <p className="mt-3 text-[1.0125rem] leading-relaxed text-ink-soft text-pretty">
              {product.description}
            </p>
          </div>

          {product.highlights.length > 0 && (
            <div className="mt-8">
              <h2 className="eyebrow">Specifications</h2>
              <ul className="mt-3 divide-y divide-line border-y border-line">
                {product.highlights.map((highlight) => (
                  <li key={highlight} className="flex gap-3 py-2.5 text-[0.95rem] text-ink">
                    <span aria-hidden className="mt-[0.55rem] h-1 w-1 shrink-0 rounded-full bg-accent-deep" />
                    {highlight}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {isAccessory && (
            <div className="mt-8">
              <h2 className="eyebrow">The five variants</h2>
              <dl className="mt-3 space-y-3">
                {SCENTS.map((scent) => (
                  <div key={scent.name} className="grid grid-cols-[7.5rem_1fr] gap-3">
                    <dt className="numeric text-[0.8rem] uppercase tracking-[0.1em] text-accent-deep">
                      {scent.name}
                    </dt>
                    <dd className="text-[0.9rem] leading-snug text-ink-soft">{scent.note}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 text-[0.82rem] text-ink-soft">
                Pick your three scents in the order notes at checkout, or tell us on WhatsApp after
                you order.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Oil kit cross-sell — on every diffuser page                         */}
      {/* ------------------------------------------------------------------ */}
      {!isAccessory && oilKit && (
        <section className="container-x pb-4">
          <div className="flex flex-col gap-5 rounded-2xl border border-accent-deep/35 bg-surface p-5 sm:flex-row sm:items-center sm:p-6">
            <div className="w-24 shrink-0 sm:w-28">
              <ProductMedia
                slug={oilKit.slug}
                name={oilKit.name}
                images={oilKit.images}
                ratio="square"
                showLabel={false}
                rings={false}
              />
            </div>
            <div className="flex-1">
              <p className="eyebrow">Add the oil</p>
              <h2 className="mt-1.5 font-display text-[1.25rem] font-semibold text-ink">
                It needs oil to smell like anything.
              </h2>
              <p className="mt-1.5 text-[0.9rem] leading-relaxed text-ink-soft">
                Three 10ml bottles for {formatInr(oilKit.priceInr)} — {SCENTS.map((s) => s.name).join(", ")}.
                Four to six drops per fill.
              </p>
            </div>
            <div className="shrink-0">
              <AddToCartButton product={oilKit} variant="outline" label={`Add oil kit — ${formatInr(oilKit.priceInr)}`} />
            </div>
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* Why it replaces candles and sprays                                  */}
      {/* ------------------------------------------------------------------ */}
      <section className="border-y border-line bg-bg-alt/50">
        <div className="container-x py-14 lg:py-16">
          <CompareBlock />
        </div>
      </section>

      {related.length > 0 && (
        <section className="container-x py-14">
          <h2 className="font-display text-[1.6rem] font-semibold text-ink">
            {isAccessory ? "Goes with" : "Other bodies"}
          </h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <ProductCard key={item.slug} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Product structured data. `availability` is intentionally PreOrder:
          stock is made in small batches and the store runs in sandbox mode. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Product",
            name: product.name,
            description: product.description,
            brand: { "@type": "Brand", name: SITE.name },
            sku: product.slug,
            offers: {
              "@type": "Offer",
              priceCurrency: "INR",
              price: product.priceInr,
              availability: "https://schema.org/PreOrder",
              url: `${SITE.url}/products/${product.slug}`,
            },
          }),
        }}
      />
    </>
  );
}
