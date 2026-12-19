import { CHAT_CONFIG } from "./config";

/**
 * Live product facts, read from the storefront at request time.
 *
 * WHY THIS IS NOT IN PINECONE
 * ---------------------------
 * A vector store is a snapshot. The moment a price changes or a variant sells
 * out, every embedded chunk quoting that number becomes a confident lie, and
 * the bot will keep repeating it until someone remembers to re-run the ingest.
 * For a storefront that is the single worst failure mode available.
 *
 * So the split is: Pinecone holds prose that ages slowly (what the product is,
 * how it works, policies), and price/stock/availability are fetched fresh here
 * and injected into the system prompt as the authoritative numbers. The prompt
 * tells Claude to prefer this table over anything a retrieved chunk says.
 *
 * Shopify exposes /products.json publicly on every storefront, so this needs no
 * credentials. If the store later moves off Shopify, this is the one file that
 * has to change.
 */

export interface LiveProduct {
  title: string;
  handle: string;
  url: string;
  productType: string;
  priceInr: number | null;
  available: boolean;
  variants: { title: string; priceInr: number; available: boolean }[];
}

interface ShopifyVariant {
  title?: string;
  price?: string;
  available?: boolean;
}

interface ShopifyProduct {
  title?: string;
  handle?: string;
  product_type?: string;
  variants?: ShopifyVariant[];
}

/**
 * Cached for a minute. A support bot answering a burst of questions should not
 * hammer the storefront, but a stale-by-a-minute price is harmless.
 */
const CACHE_TTL_MS = 60_000;
let cache: { at: number; products: LiveProduct[] } | null = null;
let inFlight: Promise<LiveProduct[]> | null = null;

async function fetchCatalog(): Promise<LiveProduct[]> {
  const url = `${CHAT_CONFIG.storefrontOrigin}/products.json?limit=250`;
  const response = await fetch(url, {
    headers: { accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    throw new Error(`Storefront returned ${response.status} for ${url}`);
  }

  const body = (await response.json()) as { products?: ShopifyProduct[] };
  const products = Array.isArray(body.products) ? body.products : [];

  const mapped = products.map((product): LiveProduct => {
    const variants = (product.variants ?? []).map((variant) => ({
      title: variant.title?.trim() || "Default",
      priceInr: Number.parseFloat(variant.price ?? "0") || 0,
      available: Boolean(variant.available),
    }));

    const inStockPrices = variants.filter((v) => v.available).map((v) => v.priceInr);
    const allPrices = variants.map((v) => v.priceInr);
    const prices = inStockPrices.length > 0 ? inStockPrices : allPrices;

    return {
      title: product.title?.trim() ?? "Untitled",
      handle: product.handle ?? "",
      url: `${CHAT_CONFIG.storefrontOrigin}/products/${product.handle ?? ""}`,
      productType: product.product_type?.trim() || "Other",
      priceInr: prices.length > 0 ? Math.min(...prices) : null,
      available: variants.some((v) => v.available),
      variants,
    };
  });

  const sellable = mapped.filter((product) =>
    CHAT_CONFIG.catalogProductTypes.includes(product.productType.toLowerCase()),
  );

  const dropped = mapped.filter((product) => !sellable.includes(product));
  if (dropped.length > 0) {
    console.warn(
      "[chat] excluded from catalogue (product_type not in CATALOG_PRODUCT_TYPES): " +
        dropped.map((p) => `${p.title} [${p.productType}]`).join(", "),
    );
  }

  return sellable;
}

/**
 * Returns the live catalogue, or an empty array if the storefront is
 * unreachable. Callers must treat empty as "I don't know the prices" rather
 * than "there are no products" — see buildSystemPrompt.
 */
export async function getLiveCatalog(): Promise<LiveProduct[]> {
  if (cache && Date.now() - cache.at < CACHE_TTL_MS) return cache.products;

  // Collapse concurrent misses into one upstream request.
  if (!inFlight) {
    inFlight = fetchCatalog()
      .then((products) => {
        cache = { at: Date.now(), products };
        return products;
      })
      .catch((error) => {
        console.error("[chat] live catalogue fetch failed:", error);
        // Serve a stale copy rather than nothing — an old price the prompt
        // labels as possibly-stale still beats the model guessing.
        return cache?.products ?? [];
      })
      .finally(() => {
        inFlight = null;
      });
  }

  return inFlight;
}

/**
 * Formats a rupee amount the way an Indian storefront writes it: the ₹ symbol,
 * lakh-style digit grouping (₹1,299 — and ₹1,00,000 rather than ₹100,000), and
 * paise shown only when there are any. Shopify hands prices over as "699.00",
 * so without the second rule every answer would read "₹699.00".
 */
export function formatRupees(amount: number): string {
  const hasPaise = Math.round(amount * 100) % 100 !== 0;
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: hasPaise ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

/** Compact, token-cheap rendering of the catalogue for the system prompt. */
export function renderCatalogForPrompt(products: LiveProduct[]): string {
  if (products.length === 0) {
    return "LIVE CATALOGUE UNAVAILABLE — the storefront could not be reached. Do not quote any price or stock status. Point the customer to the website or WhatsApp instead.";
  }

  const byType = new Map<string, LiveProduct[]>();
  for (const product of products) {
    const list = byType.get(product.productType) ?? [];
    list.push(product);
    byType.set(product.productType, list);
  }

  const lines: string[] = [];
  for (const [type, items] of byType) {
    lines.push(`${type}:`);
    for (const item of items) {
      // When a product's variants differ in price, quoting only the cheapest
      // understates it. Show the range so the bot can't promise ₹699 for a
      // variant that actually costs ₹899.
      const prices = item.variants.map((v) => v.priceInr).filter((p) => p > 0);
      const low = prices.length > 0 ? Math.min(...prices) : null;
      const high = prices.length > 0 ? Math.max(...prices) : null;

      const price =
        low === null || high === null
          ? "price unlisted"
          : low === high
            ? formatRupees(low)
            : `${formatRupees(low)}–${formatRupees(high)} depending on variant`;

      const stock = item.available ? "in stock" : "SOLD OUT";
      lines.push(`  - ${item.title} — ${price} — ${stock} — ${item.url}`);
    }
  }
  return lines.join("\n");
}
