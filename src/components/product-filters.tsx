"use client";

import { useMemo, useState } from "react";

import { ProductCard } from "@/components/product-card";
import { clsx } from "@/lib/clsx";
import type { ProductView } from "@/lib/products";

type SizeFilter = "all" | "300" | "500" | "oil";
type PriceFilter = "all" | "under-800" | "800-plus";
type SortKey = "curated" | "price-asc" | "price-desc";

const SIZE_OPTIONS: { value: SizeFilter; label: string }[] = [
  { value: "all", label: "Everything" },
  { value: "300", label: "300ml" },
  { value: "500", label: "500ml" },
  { value: "oil", label: "Oils" },
];

const PRICE_OPTIONS: { value: PriceFilter; label: string }[] = [
  { value: "all", label: "Any price" },
  { value: "under-800", label: "Under ₹800" },
  { value: "800-plus", label: "₹800 and up" },
];

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "curated", label: "Our order" },
  { value: "price-asc", label: "Price, low to high" },
  { value: "price-desc", label: "Price, high to low" },
];

function Chips<T extends string>({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <fieldset>
      <legend className="eyebrow mb-2">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const active = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(option.value)}
              className={clsx(
                "numeric rounded-full border px-3.5 py-1.5 text-[0.75rem] uppercase tracking-[0.1em] transition-colors",
                active
                  ? "border-accent-deep bg-accent-soft text-[rgb(var(--c-on-accent-soft))]"
                  : "border-line bg-surface text-ink-soft hover:border-accent-deep hover:text-ink",
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function ProductFilters({ products }: { products: ProductView[] }) {
  const [size, setSize] = useState<SizeFilter>("all");
  const [price, setPrice] = useState<PriceFilter>("all");
  const [sort, setSort] = useState<SortKey>("curated");

  const visible = useMemo(() => {
    let list = products.filter((product) => {
      if (size === "oil" && product.kind !== "accessory") return false;
      if (size === "300" && product.sizeMl !== 300) return false;
      if (size === "500" && product.sizeMl !== 500) return false;

      if (price === "under-800" && product.priceInr >= 800) return false;
      if (price === "800-plus" && product.priceInr < 800) return false;

      return true;
    });

    if (sort === "price-asc") list = [...list].sort((a, b) => a.priceInr - b.priceInr);
    if (sort === "price-desc") list = [...list].sort((a, b) => b.priceInr - a.priceInr);

    return list;
  }, [products, size, price, sort]);

  const filtered = size !== "all" || price !== "all";

  return (
    <div>
      <div className="flex flex-col gap-6 rounded-2xl border border-line bg-bg-alt/60 p-5 sm:flex-row sm:flex-wrap sm:items-end sm:gap-8">
        <Chips legend="Size" options={SIZE_OPTIONS} value={size} onChange={setSize} />
        <Chips legend="Price" options={PRICE_OPTIONS} value={price} onChange={setPrice} />

        <div className="sm:ml-auto">
          <label htmlFor="sort" className="eyebrow mb-2 block">
            Sort
          </label>
          <select
            id="sort"
            value={sort}
            onChange={(event) => setSort(event.target.value as SortKey)}
            className="field w-full sm:w-[13rem]"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p aria-live="polite" className="numeric mt-5 text-[0.75rem] uppercase tracking-[0.14em] text-ink-soft">
        {visible.length} {visible.length === 1 ? "product" : "products"}
        {filtered && (
          <>
            {" · "}
            <button
              type="button"
              onClick={() => {
                setSize("all");
                setPrice("all");
              }}
              className="underline underline-offset-4 hover:text-ink"
            >
              clear filters
            </button>
          </>
        )}
      </p>

      {visible.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-dashed border-line bg-surface p-10 text-center text-ink-soft">
          Nothing matches that combination yet. Try clearing a filter.
        </p>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((product) => (
            <ProductCard key={product.slug} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
