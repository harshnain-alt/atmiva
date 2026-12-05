/**
 * The Atmiva catalogue, in code.
 *
 * This file is the single source of truth for product copy. It is used twice:
 *   1. `prisma/seed.ts` writes these rows into the database.
 *   2. `src/lib/products.ts` falls back to it when the database is unreachable
 *      or empty, so the storefront still renders during local setup and on
 *      preview deploys before migrations have run.
 *
 * Prices are whole rupees (paise are never used at this price point).
 */

export type ProductKind = "diffuser" | "accessory";

export interface CatalogProduct {
  slug: string;
  name: string;
  kind: ProductKind;
  /** Tank capacity in ml. Null for the oil kit. */
  sizeMl: number | null;
  priceInr: number;
  tagline: string;
  description: string;
  highlights: string[];
  /**
   * Final product photography goes here, e.g. ["/products/volcano-01.jpg"].
   * While this array is empty the layout renders <ProductVisual /> placeholder
   * artwork at the correct aspect ratio for every slot.
   */
  images: string[];
  sortOrder: number;
}

export const SCENTS = [
  {
    name: "Lavender",
    note: "Soft, powdery, sedative. The one for exam-week nights.",
  },
  {
    name: "Citronella",
    note: "Sharp lemongrass. Doubles as a mosquito deterrent in monsoon months.",
  },
  {
    name: "Frankincense",
    note: "Resinous and warm. Reads as agarbatti without the smoke.",
  },
  {
    name: "Neroli",
    note: "Bitter-orange blossom. Bright, clean, good for a small room.",
  },
  {
    name: "Cinnamon",
    note: "Sweet bark spice. The festive-season default.",
  },
] as const;

export const CATALOG: CatalogProduct[] = [
  {
    slug: "volcano-diffuser",
    name: "Volcano Diffuser",
    kind: "diffuser",
    sizeMl: 300,
    priceInr: 749,
    tagline: "Ember glow, no ember.",
    description:
      "A charcoal wood-grain body with a warm ember-style core you can see through the open top. From across a dark room it reads like a small fire; up close it is cool water vapour you can put your hand through. Ultrasonic mist, one button, and a tank that runs for hours on a fill — designed for a desk corner in a room where nothing is allowed to burn.",
    highlights: [
      "300ml tank, hours of mist per fill",
      "Charcoal wood-grain finish",
      "Visible ember-style core, cool to the touch",
      "USB-C charged, runs cordless",
      "Auto shut-off when the tank runs dry",
    ],
    images: [],
    sortOrder: 10,
  },
  {
    slug: "wood-vase-diffuser",
    name: "Wood-Vase Diffuser",
    kind: "diffuser",
    sizeMl: 300,
    priceInr: 749,
    tagline: "Looks like decor, works like a diffuser.",
    description:
      "Blonde wood-grain in a tapered vase silhouette, sitting on an amber glass base that catches whatever light is in the room. This is the one to buy if you want something on a shelf that does not announce itself as a gadget — no screen, no logo, one button on the back.",
    highlights: [
      "300ml tank, hours of mist per fill",
      "Blonde wood-grain vase body",
      "Amber glass base, warm underlight",
      "USB-C charged, runs cordless",
      "Auto shut-off when the tank runs dry",
    ],
    images: [],
    sortOrder: 20,
  },
  {
    slug: "h2o-bedside-diffuser",
    name: "H2O Bedside Diffuser",
    kind: "diffuser",
    sizeMl: 300,
    priceInr: 749,
    tagline: "Built for the ninety centimetres beside your bed.",
    description:
      "A clear glass dome over a glowing ember chamber, set on a white ceramic base. Short enough to clear a bunk-bed rail, quiet enough to sleep next to, and dim enough at its lowest setting to work as a night light in a shared room without keeping your roommate up.",
    highlights: [
      "300ml tank, hours of mist per fill",
      "Glass dome over an ember chamber",
      "White ceramic base, nightstand height",
      "Low-light mode for shared rooms",
      "Auto shut-off when the tank runs dry",
    ],
    images: [],
    sortOrder: 30,
  },
  {
    slug: "7-led-dome-diffuser",
    name: "7-LED Dome Diffuser",
    kind: "diffuser",
    sizeMl: 500,
    priceInr: 1500,
    tagline: "The big tank, for the whole room.",
    description:
      "Our largest tank at 500ml, with a soft ambient LED ring that cycles through seven colours or holds on one. The dome output pushes mist higher and wider than the 300ml bodies, so it suits a full bedroom, a shared flat living room, or a stall at a flea market where you want people to smell the product from two metres away.",
    highlights: [
      "500ml tank — the longest run time we make",
      "Seven-colour ambient LED ring, or hold one",
      "Dome mist output, wider throw",
      "USB-C charged, runs cordless",
      "Auto shut-off when the tank runs dry",
    ],
    images: [],
    sortOrder: 40,
  },
  {
    slug: "essential-oil-kit",
    name: "Essential Oil Kit",
    kind: "accessory",
    sizeMl: null,
    priceInr: 249,
    tagline: "Three bottles. Pick your three.",
    description:
      "Three 10ml bottles of essential oil, chosen from five variants: Lavender, Citronella, Frankincense, Neroli and Cinnamon. Four to six drops per fill is all a 300ml tank needs, which is where the running cost of roughly ₹30 a refill comes from. Sold separately and restocked separately — the hardware is the thing you buy once.",
    highlights: [
      "3 × 10ml bottles",
      "Five variants: Lavender, Citronella, Frankincense, Neroli, Cinnamon",
      "4–6 drops per 300ml fill",
      "Works with every Atmiva diffuser",
      "Refill-first: reorder oil, keep the hardware",
    ],
    images: [],
    sortOrder: 50,
  },
];

export const CATALOG_BY_SLUG = new Map(CATALOG.map((p) => [p.slug, p]));

/** Cross-sell target: the oil kit is attached to every diffuser PDP. */
export const OIL_KIT_SLUG = "essential-oil-kit";
