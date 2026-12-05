"use client";

import { useState } from "react";

import { ProductMedia } from "@/components/product-visual";
import { clsx } from "@/lib/clsx";

/**
 * PDP gallery.
 *
 * With no photography yet, the three slots below double as the shot list for
 * the eventual photoshoot. Once `images` in src/lib/catalog.ts has entries,
 * each slot renders the corresponding photo in the same order:
 *   images[0] — packshot, 4:5 portrait, product against a plain cream sweep
 *   images[1] — detail, 4:5, the ember core / grain / base material up close
 *   images[2] — in room, 4:5, on a hostel desk or nightstand, mist visible
 */
const SLOTS = [
  { label: "Packshot", hint: "Product against a plain cream sweep" },
  { label: "Detail", hint: "Material and glow, close up" },
  { label: "In room", hint: "On a desk or nightstand, mist visible" },
];

export function ProductGallery({
  slug,
  name,
  images,
}: {
  slug: string;
  name: string;
  images: string[];
}) {
  const [active, setActive] = useState(0);
  const slotCount = Math.max(images.length, SLOTS.length);

  return (
    <div>
      <div className="relative">
        <div aria-hidden className="mist-rings absolute -inset-5 sm:-inset-8" />
        <ProductMedia
          slug={slug}
          name={name}
          images={images}
          index={active}
          ratio="portrait"
          rings={false}
          priority
          className="relative shadow-lift"
        />
      </div>

      <div
        role="tablist"
        aria-label={`${name} images`}
        className="mt-3 grid grid-cols-3 gap-3"
      >
        {Array.from({ length: slotCount }).map((_, index) => {
          const slot = SLOTS[index];
          const selected = index === active;
          return (
            <button
              key={index}
              role="tab"
              type="button"
              aria-selected={selected}
              aria-label={
                images[index]
                  ? `${name}, image ${index + 1}`
                  : `${slot?.label ?? `Image ${index + 1}`} — placeholder, ${slot?.hint ?? "photography pending"}`
              }
              onClick={() => setActive(index)}
              className={clsx(
                "rounded-xl border p-1 transition-colors",
                selected ? "border-accent-deep" : "border-transparent hover:border-line",
              )}
            >
              <ProductMedia
                slug={slug}
                name={name}
                images={images}
                index={index}
                ratio="square"
                rings={false}
                showLabel={false}
              />
              {!images[index] && slot && (
                <span className="numeric mt-1.5 block text-center text-[0.5625rem] uppercase tracking-[0.12em] text-ink-soft">
                  {slot.label}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
