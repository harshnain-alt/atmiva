import { ImageResponse } from "next/og";

import { loadOgFonts, rupee } from "@/lib/og-fonts";

/**
 * Link preview card for Instagram bio links, WhatsApp shares and Twitter.
 * Most traffic arrives through a shared link, so this is worth getting right.
 *
 * Rendered with Satori, which supports a subset of CSS: single-position
 * gradient stops only (hence the concentric borders standing in for the
 * mist-ring radial gradients), and no font of its own — see src/lib/og-fonts.ts.
 */
export const runtime = "edge";
export const alt = "Atmiva — Stop renting a smell.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  const fonts = await loadOgFonts();
  const hasFonts = fonts.length > 0;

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
          padding: "72px 80px",
          position: "relative",
          fontFamily: hasFonts ? "Work Sans" : undefined,
        }}
      >
        {/* Mist rings. Satori supports only single-position gradient stops, so
            the motif is built from concentric bordered circles instead. */}
        {[
          { size: 760, opacity: 0.3 },
          { size: 560, opacity: 0.42 },
          { size: 380, opacity: 0.55 },
          { size: 220, opacity: 0.7 },
        ].map((ring) => (
          <div
            key={ring.size}
            style={{
              position: "absolute",
              right: 200 - ring.size / 2,
              top: 240 - ring.size / 2,
              width: ring.size,
              height: ring.size,
              borderRadius: 999,
              border: `2px solid rgba(169,130,46,${ring.opacity * 0.45})`,
              display: "flex",
            }}
          />
        ))}

        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 999,
              border: "2px solid #A9822E",
              display: "flex",
            }}
          />
          <span style={{ fontSize: 30, letterSpacing: 2, color: "#26201B" }}>ATMIVA</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ fontSize: 96, lineHeight: 1, color: "#26201B", fontWeight: 700 }}>
            Stop renting
          </span>
          <span style={{ fontSize: 96, lineHeight: 1.1, color: "#7A5C1E", fontWeight: 700 }}>
            a smell.
          </span>
          <span style={{ marginTop: 28, fontSize: 30, color: "#6E6355", maxWidth: 820 }}>
            Cordless water-mist diffusers for rooms you don&apos;t own. No flame, no aerosol.
          </span>
        </div>

        <div style={{ display: "flex", gap: 28, fontSize: 24, color: "#6E6355" }}>
          <span>{rupee(749, hasFonts)} onwards</span>
          <span>·</span>
          <span>{rupee(30, hasFonts)} a refill</span>
          <span>·</span>
          <span>Zero open flames</span>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
