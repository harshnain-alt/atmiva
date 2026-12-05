/**
 * WCAG contrast audit for the Atmiva palette.
 *
 *   npm run check:contrast
 *
 * Reads the token values straight out of src/app/globals.css so the numbers
 * can never drift from what actually ships, and fails the process if any pair
 * drops below its minimum. Run it after any palette change.
 *
 * Thresholds: 4.5:1 for normal-size text (WCAG 2.1 AA, 1.4.3) and 3:1 for
 * control boundaries and focus indicators (1.4.11 non-text contrast).
 *
 * Decorative hairlines (--c-line, used for section rules and table row
 * separators) are deliberately NOT checked: they carry no information and the
 * components they sit inside are identified by their text, which is checked.
 * Form controls use --c-line-strong precisely because there the border *is*
 * the control's only boundary.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(here, "..", "src", "app", "globals.css"), "utf8");

/** Pulls `--c-x: r g b;` declarations out of a block of CSS. */
function readTokens(block) {
  const tokens = {};
  for (const match of block.matchAll(/--([\w-]+):\s*(\d+)\s+(\d+)\s+(\d+);/g)) {
    tokens[match[1]] = [Number(match[2]), Number(match[3]), Number(match[4])];
  }
  return tokens;
}

// The light palette is the first `:root {` block; the explicit dark palette is
// the `:root[data-theme="dark"]` block.
const lightBlock = css.slice(css.indexOf(":root {"), css.indexOf("@media"));
const darkStart = css.indexOf(':root[data-theme="dark"]');
const darkBlock = css.slice(darkStart, css.indexOf("}", darkStart));

const light = readTokens(lightBlock);
const dark = { ...light, ...readTokens(darkBlock) };

const luminance = ([r, g, b]) => {
  const [rl, gl, bl] = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * rl + 0.7152 * gl + 0.0722 * bl;
};

const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** [description, foreground token, background token, minimum ratio] */
const PAIRS = [
  ["body text on page", "c-ink", "c-bg", 4.5],
  ["body text on alt band", "c-ink", "c-bg-alt", 4.5],
  ["body text on card", "c-ink", "c-surface", 4.5],
  ["muted text on page", "c-ink-soft", "c-bg", 4.5],
  ["muted text on alt band", "c-ink-soft", "c-bg-alt", 4.5],
  ["muted text on card", "c-ink-soft", "c-surface", 4.5],
  ["accent text on page", "c-accent-deep", "c-bg", 4.5],
  ["accent text on alt band", "c-accent-deep", "c-bg-alt", 4.5],
  ["accent text on card", "c-accent-deep", "c-surface", 4.5],
  ["price sticker / chip text", "c-on-accent-soft", "c-accent-soft", 4.5],
  ["primary button label", "c-on-accent", "c-accent-deep", 4.5],
  ["primary button label, hover", "c-on-accent", "c-accent-hover", 4.5],
  ["focus ring on page", "c-accent-deep", "c-bg", 3],
  ["form control border vs control", "c-line-strong", "c-surface", 3],
  ["form control border vs page", "c-line-strong", "c-bg", 3],
];

let failures = 0;

for (const [themeName, tokens] of [
  ["light", light],
  ["dark", dark],
]) {
  console.log(`\n  ${themeName.toUpperCase()}`);
  for (const [label, fgName, bgName, min] of PAIRS) {
    const fg = tokens[fgName];
    const bg = tokens[bgName];
    if (!fg || !bg) {
      console.log(`  MISSING  ${label} (${!fg ? `--${fgName}` : `--${bgName}`} not found)`);
      failures += 1;
      continue;
    }
    const ratio = contrast(fg, bg);
    const ok = ratio >= min;
    if (!ok) failures += 1;
    console.log(
      `  ${ok ? "pass" : "FAIL"}  ${ratio.toFixed(2).padStart(5)}:1  (min ${min})  ${label}`,
    );
  }
}

if (failures > 0) {
  console.error(`\n  ${failures} contrast check${failures === 1 ? "" : "s"} failed.\n`);
  process.exit(1);
}

console.log(`\n  All ${PAIRS.length * 2} contrast checks pass.\n`);
