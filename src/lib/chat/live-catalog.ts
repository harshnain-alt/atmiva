import { CHAT_CONFIG } from "./config";

/**
 * Product facts read from the storefront's public /products.json.
 *
 * WHERE THIS ACTUALLY RUNS — read this before trusting a price
 * -----------------------------------------------------------
 * Nothing here runs per request. The only caller is buildLiveCatalogDocument()
 * in kb.ts, which is only called by scripts/kb-sync.ts. So this executes when
 * someone runs `npm run kb:sync` from a terminal, and at no other time.
 *
 * /api/chat does not call it. That route proxies the conversation straight to
 * Pinecone Assistant with no system-prompt injection, so every price the bot
 * quotes comes from the live-catalogue.md document sitting in Pinecone — a
 * snapshot taken at the last sync.
 *
 * The consequence is the thing this comment used to claim was designed out: a
 * price that changes in Shopify stays wrong in the bot until someone re-runs
 * the sync. Nothing detects the drift. If that matters, the fix is to call
 * getLiveCatalog() from the chat route and put the rendered table in the
 * request's system prompt, which is what an earlier version of this file
 * described but never did.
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
 * A one-minute cache, which currently does nothing.
 *
 * It was written for a per-request caller that does not exist. The only caller
 * is the sync script, which calls getLiveCatalog() once and then exits, so the
 * cache is never read. Kept because it becomes necessary the moment the chat
 * route starts calling this, and costs nothing until then.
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
 * Returns the catalogue, or an empty array if the storefront is unreachable.
 * Callers must treat empty as "I don't know the prices" rather than "there are
 * no products" — renderCatalogForPrompt below turns the empty case into an
 * explicit do-not-quote instruction rather than an empty list.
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

/**
 * Compact rendering of the catalogue.
 *
 * Despite the name, the output is not a system prompt. It becomes the body of
 * live-catalogue.md, which kb-sync uploads to Pinecone and the assistant
 * retrieves like any other document — the assistant's standing instructions
 * are what tell it to prefer this document over other chunks for prices.
 */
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
