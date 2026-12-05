export const SITE = {
  name: "Atmiva",
  domain: "atmiva.in",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  tagline: "Stop renting a smell.",
  description:
    "Atmiva makes cordless water-mist diffusers for rooms you don't own. Water, a few drops of oil, hours of scent — no flame to watch, no can to run out, no fumes in a shared room.",
  instagram: "https://instagram.com/atmiva",
  // TODO: replace with the brand's real WhatsApp Business number before launch.
  whatsapp: "https://wa.me/910000000000",
  email: "hello@atmiva.in",
  /** Flat shipping, folded into the order total. */
  shippingInr: 0,
  freeShippingNote: "Free delivery across India",
} as const;
