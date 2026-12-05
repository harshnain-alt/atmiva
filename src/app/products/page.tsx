import type { Metadata } from "next";

import { CompareBlock } from "@/components/compare-block";
import { ProductFilters } from "@/components/product-filters";
import { getProducts } from "@/lib/products";

export const metadata: Metadata = {
  title: "Shop the diffusers",
  description:
    "Four cordless water-mist diffusers from ₹749 and a ₹249 essential oil kit. Flameless, propellant-free, made for hostels, PGs and first rented flats.",
  alternates: { canonical: "/products" },
  openGraph: {
    title: "Shop Atmiva diffusers",
    description:
      "Four cordless water-mist diffusers from ₹749 and a ₹249 essential oil kit. Flameless, propellant-free.",
    url: "/products",
  },
};

// The catalogue changes rarely and traffic arrives in bursts from social
// links, so serve this from the cache and refresh it in the background.
// After editing catalog.ts and re-seeding, a new build (or waiting out the
// window) picks the change up.
export const revalidate = 300;

export default async function ProductsPage() {
  const products = await getProducts();

  return (
    <>
      <section className="border-b border-line">
        <div className="container-x py-12 lg:py-16">
          <nav aria-label="Breadcrumb" className="numeric text-[0.7rem] uppercase tracking-[0.14em] text-ink-soft">
            Shop
          </nav>
          <h1 className="mt-4 max-w-2xl text-display-lg text-ink text-balance">
            Buy the hardware once. Refill the smell for ₹30.
          </h1>
          <p className="mt-5 max-w-xl text-[1.0125rem] leading-relaxed text-ink-soft text-pretty">
            Every diffuser runs on water and a few drops of oil. No flame, no propellant, nothing
            that a hostel warden can object to. Pick a body you&rsquo;d actually want on your desk.
          </p>
        </div>
      </section>

      <section className="container-x py-10 lg:py-14">
        <ProductFilters products={products} />
      </section>

      <section className="border-t border-line bg-bg-alt/50">
        <div className="container-x py-16">
          <CompareBlock />
        </div>
      </section>
    </>
  );
}
