/**
 * Fonts for the generated Open Graph cards.
 *
 * Satori (which renders /opengraph-image) ships no fonts of its own and its
 * built-in fallback has no ₹ glyph — a rupee price would render as a tofu box
 * on every WhatsApp and Instagram link preview, which is the one place this
 * brand cannot afford to look broken.
 *
 * So we fetch a *subset* of Work Sans (the brand body face) containing only
 * the characters the card actually draws. Google's CSS API returns TrueType
 * when no browser User-Agent is sent, which is the format Satori wants, and
 * the subset is a couple of kilobytes rather than the full face.
 *
 * If the fetch fails for any reason the card still renders, using Satori's
 * fallback font and the ASCII "Rs" spelling — see `rupee()` below.
 */

export interface OgFont {
  name: string;
  data: ArrayBuffer;
  weight: 400 | 700;
  style: "normal";
}

const FAMILY = "Work Sans";
const WEIGHTS = [400, 700] as const;

/** Everything that might appear on a card, so one subset covers every SKU. */
const GLYPHS =
  "₹·—’'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .,:;!?()[]-/&%+";

async function fetchFace(weight: number, text: string): Promise<OgFont | null> {
  try {
    const cssUrl =
      `https://fonts.googleapis.com/css2?family=${encodeURIComponent(FAMILY)}:wght@${weight}` +
      `&text=${encodeURIComponent(text)}`;

    // No User-Agent header on purpose: Google then serves TrueType rather than
    // woff2, which Satori cannot parse.
    const cssResponse = await fetch(cssUrl);
    if (!cssResponse.ok) return null;

    const css = await cssResponse.text();
    const match = css.match(/src:\s*url\((https:[^)]+)\)\s*format\('truetype'\)/);
    if (!match) return null;

    const fontResponse = await fetch(match[1]);
    if (!fontResponse.ok) return null;

    return {
      name: FAMILY,
      data: await fontResponse.arrayBuffer(),
      weight: weight as 400 | 700,
      style: "normal",
    };
  } catch {
    return null;
  }
}

/**
 * Returns the loaded faces, or an empty array if the network is unavailable.
 * Callers pass the result straight to ImageResponse's `fonts` option, which
 * treats an empty array the same as omitting it.
 */
export async function loadOgFonts(): Promise<OgFont[]> {
  const faces = await Promise.all(WEIGHTS.map((weight) => fetchFace(weight, GLYPHS)));
  const loaded = faces.filter((face): face is OgFont => face !== null);
  // Both weights or none — a card rendered half in Work Sans and half in the
  // fallback looks worse than one rendered consistently in the fallback.
  return loaded.length === WEIGHTS.length ? loaded : [];
}

/**
 * Formats a rupee amount for an OG card. Uses the ₹ sign only when a font that
 * actually contains the glyph was loaded, and the ASCII "Rs" spelling
 * otherwise, so the card never shows a tofu box.
 */
export function rupee(amount: number, fontsLoaded: boolean): string {
  const value = amount.toLocaleString("en-IN", { maximumFractionDigits: 0 });
  return fontsLoaded ? `₹${value}` : `Rs ${value}`;
}
