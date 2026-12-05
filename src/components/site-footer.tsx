import Link from "next/link";

import { SITE } from "@/lib/site";

const COLUMNS = [
  {
    title: "Shop",
    links: [
      { href: "/products", label: "All diffusers" },
      { href: "/products/volcano-diffuser", label: "Volcano" },
      { href: "/products/wood-vase-diffuser", label: "Wood-Vase" },
      { href: "/products/h2o-bedside-diffuser", label: "H2O Bedside" },
      { href: "/products/7-led-dome-diffuser", label: "7-LED Dome" },
      { href: "/products/essential-oil-kit", label: "Essential oil kit" },
    ],
  },
  {
    title: "Understand",
    links: [
      { href: "/#how-it-works", label: "How it works" },
      { href: "/#compare", label: "Candles vs sprays vs Atmiva" },
      { href: "/#story", label: "Why we built it" },
      { href: "/#waitlist", label: "Join the waitlist" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line bg-bg-alt">
      <div className="container-x grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2 lg:col-span-2">
          <p className="font-display text-2xl font-semibold text-ink">Atmiva</p>
          <p className="mt-3 max-w-sm text-[0.95rem] leading-relaxed text-ink-soft">
            Cordless water-mist diffusers for rooms you don&rsquo;t own. Built in India, shipped
            from India.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a href={SITE.instagram} className="btn-outline px-4 py-2 text-[0.8rem]" rel="me noreferrer">
              Instagram
            </a>
            <a href={SITE.whatsapp} className="btn-outline px-4 py-2 text-[0.8rem]" rel="noreferrer">
              WhatsApp us
            </a>
          </div>
        </div>

        {COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2 className="eyebrow">{column.title}</h2>
            <ul className="mt-4 space-y-2.5">
              {column.links.map((link) => (
                <li key={link.href + link.label}>
                  <Link href={link.href} className="text-[0.9rem] text-ink-soft transition-colors hover:text-ink">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="border-t border-line">
        <div className="container-x flex flex-col gap-2 py-5 text-[0.8rem] text-ink-soft sm:flex-row sm:items-center sm:justify-between">
          <p className="numeric">
            © {new Date().getFullYear()} Atmiva · {SITE.freeShippingNote}
          </p>
          <p>
            Questions:{" "}
            <a href={`mailto:${SITE.email}`} className="text-ink underline underline-offset-4">
              {SITE.email}
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
