"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { useCart } from "@/components/cart-provider";
import { clsx } from "@/lib/clsx";
import type { ProductView } from "@/lib/products";

type Variant = "primary" | "outline" | "compact";

export function AddToCartButton({
  product,
  quantity = 1,
  variant = "primary",
  className,
  label = "Add to cart",
}: {
  product: Pick<ProductView, "slug" | "name" | "priceInr" | "sizeMl" | "kind" | "images">;
  quantity?: number;
  variant?: Variant;
  className?: string;
  label?: string;
}) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => () => clearTimeout(timer.current), []);

  function onClick() {
    add(
      {
        slug: product.slug,
        name: product.name,
        priceInr: product.priceInr,
        sizeMl: product.sizeMl,
        kind: product.kind,
        images: product.images,
      },
      quantity,
    );
    setAdded(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(false), 2600);
  }

  const base =
    variant === "primary" ? "btn-primary" : variant === "outline" ? "btn-outline" : "btn-outline px-4 py-2 text-[0.8rem]";

  return (
    <span className={clsx("inline-flex flex-wrap items-center gap-3", className)}>
      <button type="button" onClick={onClick} className={base}>
        {added ? "Added" : label}
      </button>
      {/* Announced to screen readers, and a visible shortcut once something is in. */}
      <span aria-live="polite" className="text-[0.82rem] text-ink-soft">
        {added ? (
          <>
            {product.name} added.{" "}
            <Link href="/cart" className="text-ink underline underline-offset-4">
              View cart
            </Link>
          </>
        ) : (
          ""
        )}
      </span>
    </span>
  );
}
