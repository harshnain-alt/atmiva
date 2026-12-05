import Link from "next/link";

import { AddToCartButton } from "@/components/add-to-cart-button";
import { ProductMedia } from "@/components/product-visual";
import { formatInr, formatSize } from "@/lib/format";
import type { ProductView } from "@/lib/products";

/**
 * Hang-tag card: punched hole at the top (via .hang-tag::before), rounded
 * bottom corners, and a rotated mono price sticker overlapping the image —
 * the physical tag you'd find on the product at a flea-market stall.
 */
export function ProductCard({ product }: { product: ProductView }) {
  return (
    <article className="hang-tag group flex h-full flex-col overflow-hidden">
      <div className="px-3 pb-3 pt-7">
        <Link
          href={`/products/${product.slug}`}
          className="relative block rounded-xl"
          tabIndex={-1}
          aria-hidden
        >
          <ProductMedia
            slug={product.slug}
            name={product.name}
            images={product.images}
            ratio="square"
            className="transition-transform duration-500 group-hover:scale-[1.015]"
          />
          <span className="price-sticker absolute right-2.5 top-2.5 shadow-sm">
            {formatInr(product.priceInr)}
          </span>
        </Link>
      </div>

      <div className="flex flex-1 flex-col gap-2 border-t border-dashed border-line px-4 pb-5 pt-4">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-display text-lg font-semibold leading-tight text-ink">
            <Link href={`/products/${product.slug}`} className="after:absolute after:inset-0">
              {product.name}
            </Link>
          </h3>
          <span className="numeric shrink-0 text-[0.7rem] uppercase tracking-[0.14em] text-ink-soft">
            {formatSize(product.sizeMl, product.kind)}
          </span>
        </div>

        <p className="text-[0.88rem] leading-relaxed text-ink-soft text-pretty">{product.tagline}</p>

        <div className="relative z-10 mt-auto pt-3">
          <AddToCartButton product={product} variant="compact" />
        </div>
      </div>
    </article>
  );
}
