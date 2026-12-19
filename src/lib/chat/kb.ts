import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

import { CHAT_CONFIG, UNREVIEWED_MARKER } from "./config";
import { getLiveCatalog, renderCatalogForPrompt } from "./live-catalog";

/**
 * Builds the documents uploaded to the Pinecone Assistant.
 *
 * Pinecone does the chunking and embedding, so this module's job is simply to
 * produce good *documents* — self-contained markdown files, each about one
 * thing, titled so that a citation reads sensibly to a customer.
 *
 * Three sources:
 *   1. "Live catalogue" — every product with its current price, stock and URL,
 *      regenerated from the storefront on each sync. This is the one document
 *      the assistant is told to trust for numbers.
 *   2. One document per product, built from the storefront's own description.
 *      The brand's real copy, not invented text.
 *   3. The markdown files in content/knowledge/, which the founder owns.
 */

export interface KnowledgeDocument {
  /** Filename as it will appear in Pinecone and in citations. */
  name: string;
  content: string;
}

function stripHtml(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6])>/gi, "\n")
    .replace(/<li[^>]*>/gi, "- ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Safe filename fragment from a product handle. */
function slugify(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "item";
}

interface ShopifyProductFull {
  title?: string;
  handle?: string;
  product_type?: string;
  body_html?: string;
  tags?: string[];
  variants?: { title?: string; price?: string; available?: boolean }[];
}

/**
 * The authoritative price/stock document.
 *
 * Kept as its own small file so a sync can replace it cheaply without
 * re-uploading every product description, and so the assistant instructions can
 * refer to it by name ("Live catalogue") when told which source wins.
 */
export async function buildLiveCatalogDocument(): Promise<KnowledgeDocument> {
  const products = await getLiveCatalog();
  const generatedAt = new Date().toISOString();

  const body = [
    "# Live catalogue",
    "",
    "This document is regenerated from the Atmiva storefront every time the",
    "knowledge base is synced. It is the authoritative source for prices and",
    "stock. If any other document disagrees with it, this one is correct.",
    "",
    `Last regenerated: ${generatedAt}`,
    "",
    renderCatalogForPrompt(products),
    "",
    "## Notes",
    "",
    "Prices are in Indian rupees, as shown on the storefront at the time this",
    "document was regenerated. They are the price of the item alone: they do not",
    "include delivery, and no discount or offer code is applied to them.",
    "",
    "Whether GST is included is not recorded here. If a customer asks about GST,",
    "tax, or an invoice, say you don't know and point them to WhatsApp — do not",
    "infer it from the price.",
    "",
    "A product marked SOLD OUT cannot currently be ordered.",
  ].join("\n");

  return { name: "live-catalogue.md", content: body };
}

/** One document per product, from the storefront's own description. */
export async function buildProductDocuments(): Promise<KnowledgeDocument[]> {
  const url = `${CHAT_CONFIG.storefrontOrigin}/products.json?limit=250`;
  const response = await fetch(url, { headers: { accept: "application/json" } });
  if (!response.ok) {
    throw new Error(`Could not read ${url} — HTTP ${response.status}`);
  }

  const body = (await response.json()) as { products?: ShopifyProductFull[] };
  const documents: KnowledgeDocument[] = [];

  const excluded: string[] = [];

  for (const product of body.products ?? []) {
    const title = product.title?.trim();
    const handle = product.handle;
    if (!title || !handle) continue;

    // Same gate as the live catalogue. This function reads /products.json
    // independently, so without it a test product is kept out of the price
    // table but still gets a document of its own for the bot to retrieve.
    const productType = product.product_type?.trim() || "Other";
    if (!CHAT_CONFIG.catalogProductTypes.includes(productType.toLowerCase())) {
      excluded.push(`${title} [${productType}]`);
      continue;
    }

    const description = stripHtml(product.body_html ?? "");
    const productUrl = `${CHAT_CONFIG.storefrontOrigin}/products/${handle}`;
    const variantNames = (product.variants ?? [])
      .map((v) => v.title?.trim())
      .filter((t): t is string => Boolean(t) && t !== "Default Title");

    const lines = [
      `# ${title}`,
      "",
      `Product page: ${productUrl}`,
      product.product_type ? `Category: ${product.product_type}` : null,
      variantNames.length > 0 ? `Options: ${variantNames.join(", ")}` : null,
      product.tags?.length ? `Tags: ${product.tags.join(", ")}` : null,
      "",
      // Prices deliberately omitted — see the Live catalogue document.
      "For the current price and whether this is in stock, see the Live catalogue document.",
      "",
      description || "(No description published on the storefront yet.)",
    ].filter((line) => line !== null);

    documents.push({
      name: `product-${slugify(handle)}.md`,
      content: lines.join("\n"),
    });
  }

  if (excluded.length > 0) {
    console.warn(
      "[chat] no product document written (product_type not in CATALOG_PRODUCT_TYPES): " +
        excluded.join(", "),
    );
  }

  return documents;
}

export interface GuideLoadResult {
  documents: KnowledgeDocument[];
  /** Files skipped because they still carry the unreviewed marker. */
  skipped: string[];
}

/**
 * Guide and policy documents from content/knowledge/.
 *
 * Any file still containing UNREVIEWED_MARKER is skipped, loudly. That is the
 * safety catch: the starter documents ship with placeholders for facts only the
 * founder knows, and until a human replaces them the bot must not be able to
 * recite them. README.md is excluded by name — it is instructions for the
 * founder, not something a customer should ever be told.
 */
export async function buildGuideDocuments(dir: string): Promise<GuideLoadResult> {
  let entries: string[];
  try {
    entries = await readdir(dir);
  } catch {
    return { documents: [], skipped: [] };
  }

  const documents: KnowledgeDocument[] = [];
  const skipped: string[] = [];

  for (const entry of entries.sort()) {
    if (!entry.endsWith(".md")) continue;
    if (entry.toLowerCase() === "readme.md") continue;

    const raw = await readFile(path.join(dir, entry), "utf8");
    if (raw.includes(UNREVIEWED_MARKER)) {
      skipped.push(entry);
      continue;
    }
    documents.push({ name: entry, content: raw.trim() });
  }

  return { documents, skipped };
}
