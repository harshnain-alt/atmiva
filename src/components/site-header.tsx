"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { useCart } from "@/components/cart-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { clsx } from "@/lib/clsx";

const NAV = [
  { href: "/products", label: "Shop" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#compare", label: "Why not candles" },
  { href: "/#waitlist", label: "Waitlist" },
];

/** Concentric mist rings around an A — the brand mark. */
function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden fill="none">
      <circle cx="16" cy="16" r="14.5" stroke="currentColor" strokeOpacity="0.18" />
      <circle cx="16" cy="16" r="10" stroke="currentColor" strokeOpacity="0.32" />
      <circle cx="16" cy="16" r="5.5" stroke="currentColor" strokeOpacity="0.55" />
      <path d="M16 8.5 L20.5 21 M16 8.5 L11.5 21 M13.2 17.4 H18.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

function CartCount() {
  const { itemCount, hydrated } = useCart();
  if (!hydrated || itemCount === 0) return null;
  return (
    <span className="numeric absolute -right-1.5 -top-1.5 flex h-[1.15rem] min-w-[1.15rem] items-center justify-center rounded-full bg-accent-deep px-1 text-[0.625rem] font-semibold text-[rgb(var(--c-on-accent))]">
      {itemCount}
    </span>
  );
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-md">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-full focus:bg-accent-deep focus:px-4 focus:py-2 focus:text-sm focus:text-[rgb(var(--c-on-accent))]"
      >
        Skip to content
      </a>

      <div className="container-x flex h-16 items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5 text-ink" aria-label="Atmiva, home">
          <Mark className="h-7 w-7 text-accent-deep" />
          <span className="font-display text-[1.35rem] font-semibold tracking-[0.02em]">Atmiva</span>
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-7 md:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-[0.9rem] text-ink-soft transition-colors hover:text-ink"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />

          <Link
            href="/cart"
            className="relative inline-flex h-9 items-center gap-2 rounded-full border border-line bg-surface px-3.5 text-sm text-ink transition-colors hover:border-accent-deep hover:text-accent-deep"
          >
            <svg viewBox="0 0 24 24" className="h-[1.05rem] w-[1.05rem]" fill="none" aria-hidden>
              <path
                d="M4 6h2.2l1.8 10.2a1.6 1.6 0 0 0 1.6 1.3h7.8a1.6 1.6 0 0 0 1.57-1.27L20.4 9H7"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="10" cy="20" r="1.3" fill="currentColor" />
              <circle cx="17.5" cy="20" r="1.3" fill="currentColor" />
            </svg>
            <span className="hidden sm:inline">Cart</span>
            <CartCount />
          </Link>

          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-ink md:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden>
              {open ? (
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              ) : (
                <path d="M4 8h16M4 16h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>
      </div>

      <nav
        id="mobile-nav"
        aria-label="Primary, mobile"
        className={clsx("overflow-hidden border-t border-line bg-surface md:hidden", open ? "block" : "hidden")}
      >
        <ul className="container-x divide-y divide-line py-1">
          {NAV.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="block py-3.5 text-[0.95rem] text-ink">
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
