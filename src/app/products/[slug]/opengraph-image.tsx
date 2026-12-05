import { ImageResponse } from "next/og";

import { CATALOG_BY_SLUG } from "@/lib/catalog";
import { loadOgFonts, rupee } from "@/lib/og-fonts";

/**
 * Per-product link preview card.
 *
 * Most traffic reaches a product page through a link pasted into WhatsApp or
 * an Instagram story, and the preview card is the whole first impression —
 * so each SKU gets its own with the real name, size and price.
 *
 * Reads the in-code catalogue rather than the database: this runs on the edge
 * runtime, where Prisma isn't available, and the copy is the same source of
 * truth the seed script uses.
 */
export const runtime = "edge";
export const alt = "Atmiva diffuser";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function ProductOgImage({ params }: { params: { slug: string } }) {
  const product = CATALOG_BY_SLUG.get(params.slug);
  const fonts = await loadOgFonts();
  const hasFonts = fonts.length > 0;

  const name = product?.name ?? "Atmiva";
  const tagline = product?.tagline ?? "Stop renting a smell.";
  const price = rupee(product?.priceInr ?? 749, hasFonts);
  const sizeLabel = product
    ? product.kind === "accessory"
      ? "3 x 10ml"
      : `${product.sizeMl}ml`
    : "300ml";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#F6F1E4",
          padding: "68px 80px",
          position: "relative",
          fontFamily: hasFonts ? "Work Sans" : undefined,
        }}
      >
        {/* Mist rings, drawn as concentric borders — Satori supports only
            single-position gradient stops, so no radial-gradient here. */}
        {[820, 620, 430, 260].map((ringSize, index) => (
          <div
            key={ringSize}
            style={{
              position: "absolute",
              right: 230 - ringSize / 2,
              top: 315 - ringSize / 2,
              width: ringSize,
              height: ringSize,
              borderRadius: 999,
              border: `2px solid rgba(169,130,46,${0.14 + index * 0.07})`,
              display: "flex",
            }}
          />
        ))}

        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 999,
              border: "2px solid #A9822E",
              display: "flex",
            }}
          />
          <span style={{ fontSize: 27, letterSpacing: 2, color: "#26201B" }}>ATMIVA</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", maxWidth: 740 }}>
          <span style={{ fontSize: 78, lineHeight: 1.05, color: "#26201B", fontWeight: 700 }}>
            {name}
          </span>
          <span style={{ marginTop: 22, fontSize: 32, color: "#6E6355" }}>{tagline}</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 26, fontSize: 28 }}>
          <span
            style={{
              background: "#DCC48B",
              border: "2px solid #7A5C1E",
              borderRadius: 8,
              padding: "10px 22px",
              color: "#7A5C1E",
              fontWeight: 700,
              display: "flex",
            }}
          >
            {price}
          </span>
          <span style={{ color: "#6E6355" }}>{sizeLabel}</span>
          <span style={{ color: "#6E6355" }}>·</span>
          <span style={{ color: "#6E6355" }}>No flame, no aerosol</span>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
