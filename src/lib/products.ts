import { CATALOG, CATALOG_BY_SLUG, type CatalogProduct } from "@/lib/catalog";
import { prisma } from "@/lib/prisma";

/**
 * The shape every UI component consumes. Deliberately identical whether the
 * row came from Postgres/SQLite or from the in-code catalogue fallback.
 */
export interface ProductView {
  id: string;
  slug: string;
  name: string;
  kind: string;
  sizeMl: number | null;
  priceInr: number;
  tagline: string;
  description: string;
  highlights: string[];
  images: string[];
  sortOrder: number;
}

function parseJsonArray(value: string | null | undefined): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

function fromCatalog(p: CatalogProduct): ProductView {
  // Catalogue fallback rows use the slug as a stable synthetic id so that the
  // cart keeps working before the database has been seeded.
  return { id: `catalog:${p.slug}`, ...p };
}

let warnedAboutFallback = false;
function warnFallback(reason: unknown) {
  if (warnedAboutFallback) return;
  warnedAboutFallback = true;
  console.warn(
    "[atmiva] Falling back to the in-code catalogue (src/lib/catalog.ts). " +
      "Run `npm run db:push && npm run db:seed` to serve products from the database.",
    reason instanceof Error ? reason.message : reason,
  );
}

export async function getProducts(): Promise<ProductView[]> {
  try {
    const rows = await prisma.product.findMany({
      where: { active: true },
      orderBy: { sortOrder: "asc" },
    });
    if (rows.length === 0) throw new Error("product table is empty");
    return rows.map((r) => ({
      id: r.id,
      slug: r.slug,
      name: r.name,
      kind: r.kind,
      sizeMl: r.sizeMl,
      priceInr: r.priceInr,
      tagline: r.tagline,
      description: r.description,
      highlights: parseJsonArray(r.highlights),
      images: parseJsonArray(r.images),
      sortOrder: r.sortOrder,
    }));
  } catch (error) {
    warnFallback(error);
    return CATALOG.map(fromCatalog);
  }
}

export async function getProductBySlug(slug: string): Promise<ProductView | null> {
  const all = await getProducts();
  return all.find((p) => p.slug === slug) ?? null;
}

export function getCatalogProductBySlug(slug: string): ProductView | null {
  const p = CATALOG_BY_SLUG.get(slug);
  return p ? fromCatalog(p) : null;
}

/**
 * Resolves cart line items (which carry client-supplied ids and prices) back to
 * trusted server-side prices. Never trust the price sent by the browser.
 */
export async function resolveCartLines(
  lines: { slug: string; quantity: number }[],
): Promise<{ product: ProductView; quantity: number }[]> {
  const products = await getProducts();
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const resolved: { product: ProductView; quantity: number }[] = [];
  for (const line of lines) {
    const product = bySlug.get(line.slug);
    if (!product) continue;
    const quantity = Math.max(1, Math.min(20, Math.floor(line.quantity)));
    resolved.push({ product, quantity });
  }
  return resolved;
}
