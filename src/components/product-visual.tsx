import { clsx } from "@/lib/clsx";

/* ===========================================================================
   PLACEHOLDER PRODUCT IMAGERY
   ---------------------------------------------------------------------------
   Real product photography does not exist yet. Rather than ship broken <img>
   tags or grey boxes, every image slot renders a hand-drawn SVG of the actual
   product silhouette at the exact aspect ratio the final photo will occupy.

   >>> HOW TO DROP IN REAL PHOTOGRAPHY <<<
   1. Put the files in public/products/, e.g.
        public/products/volcano-diffuser-01.jpg
   2. Add the paths to the matching product's `images` array in
        src/lib/catalog.ts
      (then re-run `npm run db:seed`, or edit the row in Prisma Studio).
   3. Nothing else changes: <ProductMedia /> below already prefers a real
      image when images[index] exists and only falls back to this artwork
      when it does not.

   Shot list / aspect ratios used by the layouts:
     ratio="square"    1:1   — product cards, gallery thumbnails
     ratio="portrait"  4:5   — PDP hero (best for the tall diffuser bodies)
     ratio="wide"     16:9   — home hero, lifestyle / in-room shots
   =========================================================================== */

type Ratio = "square" | "portrait" | "wide";

const RATIO_CLASS: Record<Ratio, string> = {
  square: "aspect-square",
  portrait: "aspect-[4/5]",
  wide: "aspect-[16/9]",
};

const INK_SOFT = "rgb(var(--c-ink-soft))";
const LINE = "rgb(var(--c-line))";
const ACCENT = "rgb(var(--c-accent))";
const ACCENT_DEEP = "rgb(var(--c-accent-deep))";
const ACCENT_SOFT = "rgb(var(--c-accent-soft))";
// Material colours for the placeholder artwork. Unlike the UI tokens above,
// these stay recognisably charcoal / ceramic / blonde wood in BOTH themes —
// they describe the physical product, so they must not invert. They only
// lighten in dark mode, enough to stay legible against the dark ground.
const CHARCOAL = "rgb(var(--c-art-charcoal))";
const CERAMIC = "rgb(var(--c-art-ceramic))";
const WOOD = "rgb(var(--c-art-wood))";

function MistGradient({ id }: { id: string }) {
  return (
    <linearGradient id={id} x1="0" y1="1" x2="0" y2="0">
      <stop offset="0%" stopColor={ACCENT} stopOpacity="0.55" />
      <stop offset="100%" stopColor={ACCENT} stopOpacity="0" />
    </linearGradient>
  );
}

/** Rising mist plume shared by every diffuser drawing. */
function Mist({ x = 100, y = 56, id }: { x?: number; y?: number; id: string }) {
  return (
    <g className="animate-mist-drift" style={{ transformOrigin: `${x}px ${y}px` }} opacity={0.85}>
      <path
        d={`M${x} ${y} C ${x - 16} ${y - 18}, ${x + 14} ${y - 26}, ${x - 4} ${y - 46}`}
        stroke={`url(#${id})`}
        strokeWidth="7"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d={`M${x + 14} ${y + 2} C ${x + 26} ${y - 14}, ${x + 4} ${y - 22}, ${x + 18} ${y - 38}`}
        stroke={`url(#${id})`}
        strokeWidth="5"
        strokeLinecap="round"
        fill="none"
        opacity={0.7}
      />
      <path
        d={`M${x - 15} ${y + 3} C ${x - 26} ${y - 10}, ${x - 8} ${y - 18}, ${x - 20} ${y - 32}`}
        stroke={`url(#${id})`}
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
        opacity={0.55}
      />
    </g>
  );
}

function Shelf() {
  return <line x1="34" y1="230" x2="166" y2="230" stroke={LINE} strokeWidth="1.5" />;
}

function VolcanoArt({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <MistGradient id={`${uid}-mist`} />
        <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={CHARCOAL} />
          <stop offset="45%" stopColor={CHARCOAL} stopOpacity="0.78" />
          <stop offset="100%" stopColor={CHARCOAL} />
        </linearGradient>
        <radialGradient id={`${uid}-ember`}>
          <stop offset="0%" stopColor={ACCENT_DEEP} />
          <stop offset="60%" stopColor={ACCENT} />
          <stop offset="100%" stopColor={ACCENT} stopOpacity="0.2" />
        </radialGradient>
      </defs>
      <Mist id={`${uid}-mist`} y={70} />
      {/* tapered volcano body */}
      <path
        d="M72 228 L86 96 Q100 84 114 96 L128 228 Z"
        fill={`url(#${uid}-body)`}
        stroke={CHARCOAL}
        strokeWidth="1"
      />
      {/* wood-grain striations */}
      {[0, 1, 2, 3].map((i) => (
        <path
          key={i}
          d={`M${83 + i * 11} ${100 + i * 3} L${79 + i * 11} 224`}
          stroke={CERAMIC}
          strokeOpacity="0.16"
          strokeWidth="1.5"
          fill="none"
        />
      ))}
      {/* ember core visible through the open top */}
      <ellipse
        cx="100"
        cy="92"
        rx="15"
        ry="6"
        fill={`url(#${uid}-ember)`}
        className="animate-ember-pulse"
      />
      <ellipse cx="100" cy="92" rx="15" ry="6" fill="none" stroke={ACCENT_DEEP} strokeWidth="1.2" />
      <Shelf />
    </>
  );
}

function VaseArt({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <MistGradient id={`${uid}-mist`} />
        <linearGradient id={`${uid}-wood`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={WOOD} />
          <stop offset="52%" stopColor={WOOD} stopOpacity="0.72" />
          <stop offset="100%" stopColor={ACCENT_DEEP} stopOpacity="0.6" />
        </linearGradient>
      </defs>
      <Mist id={`${uid}-mist`} y={78} />
      {/* blonde wood vase silhouette */}
      <path
        d="M84 100 Q76 150 82 186 L118 186 Q124 150 116 100 Q100 92 84 100 Z"
        fill={`url(#${uid}-wood)`}
        stroke={ACCENT_DEEP}
        strokeOpacity="0.5"
        strokeWidth="1"
      />
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d={`M${90 + i * 10} 102 Q${86 + i * 10} 145 ${89 + i * 10} 184`}
          stroke={ACCENT_DEEP}
          strokeOpacity="0.22"
          strokeWidth="1.4"
          fill="none"
        />
      ))}
      <ellipse cx="100" cy="100" rx="16" ry="5.5" fill={CERAMIC} stroke={ACCENT_DEEP} strokeOpacity="0.5" />
      {/* amber glass base */}
      <path
        d="M78 186 L122 186 L126 224 L74 224 Z"
        fill={ACCENT}
        fillOpacity="0.35"
        stroke={ACCENT_DEEP}
        strokeOpacity="0.55"
      />
      <path d="M74 224 L126 224" stroke={ACCENT_DEEP} strokeWidth="2" strokeOpacity="0.7" />
      <ellipse cx="100" cy="210" rx="18" ry="6" fill={ACCENT} fillOpacity="0.4" className="animate-ember-pulse" />
      <Shelf />
    </>
  );
}

function BedsideArt({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <MistGradient id={`${uid}-mist`} />
        <radialGradient id={`${uid}-ember`}>
          <stop offset="0%" stopColor={ACCENT_DEEP} />
          <stop offset="100%" stopColor={ACCENT} stopOpacity="0.15" />
        </radialGradient>
      </defs>
      <Mist id={`${uid}-mist`} y={112} />
      {/* glass dome */}
      <path
        d="M62 188 A38 44 0 0 1 138 188 Z"
        fill={ACCENT_SOFT}
        fillOpacity="0.3"
        stroke={INK_SOFT}
        strokeOpacity="0.55"
        strokeWidth="1.4"
      />
      <path
        d="M78 178 A26 30 0 0 1 92 152"
        stroke={CERAMIC}
        strokeOpacity="0.75"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
      {/* ember chamber inside the dome */}
      <ellipse cx="100" cy="180" rx="18" ry="9" fill={`url(#${uid}-ember)`} className="animate-ember-pulse" />
      {/* white ceramic base */}
      <path d="M56 188 L144 188 L138 222 L62 222 Z" fill={CERAMIC} stroke={LINE} strokeWidth="1.4" />
      <circle cx="100" cy="206" r="3.5" fill={INK_SOFT} opacity="0.5" />
      <Shelf />
    </>
  );
}

function DomeLedArt({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <MistGradient id={`${uid}-mist`} />
      </defs>
      <Mist id={`${uid}-mist`} y={96} />
      {/* wide dome */}
      <path d="M52 176 A48 52 0 0 1 148 176 Z" fill={CERAMIC} stroke={LINE} strokeWidth="1.5" />
      <path
        d="M74 168 A30 34 0 0 1 90 138"
        stroke={ACCENT_SOFT}
        strokeOpacity="0.8"
        strokeWidth="3.5"
        fill="none"
        strokeLinecap="round"
      />
      {/* mist port */}
      <ellipse cx="100" cy="126" rx="9" ry="3.5" fill={ACCENT_SOFT} stroke={ACCENT_DEEP} strokeOpacity="0.4" />
      {/* seven-point LED ring, drawn in brand tints rather than literal rainbow */}
      <g className="animate-ember-pulse">
        {Array.from({ length: 7 }).map((_, i) => {
          const angle = Math.PI + (Math.PI / 6) * i;
          const cx = 100 + Math.cos(angle) * 40;
          const cy = 180 + Math.sin(angle) * 14;
          return <circle key={i} cx={cx} cy={cy} r="3" fill={ACCENT} opacity={0.35 + i * 0.09} />;
        })}
      </g>
      <path d="M48 176 L152 176 L146 220 L54 220 Z" fill={ACCENT_SOFT} fillOpacity="0.45" stroke={LINE} strokeWidth="1.4" />
      <rect x="90" y="196" width="20" height="6" rx="3" fill={INK_SOFT} opacity="0.35" />
      <Shelf />
    </>
  );
}

function OilKitArt() {
  const bottles = [
    { x: 62, h: 62 },
    { x: 100, h: 76 },
    { x: 138, h: 62 },
  ];
  return (
    <>
      {bottles.map((b, i) => (
        <g key={i}>
          {/* amber apothecary bottle */}
          <rect
            x={b.x - 15}
            y={226 - b.h}
            width="30"
            height={b.h}
            rx="5"
            fill={ACCENT}
            fillOpacity="0.34"
            stroke={ACCENT_DEEP}
            strokeOpacity="0.55"
            strokeWidth="1.2"
          />
          {/* oil fill line */}
          <rect x={b.x - 15} y={238 - b.h * 0.55} width="30" height={b.h * 0.55 - 12} fill={ACCENT} fillOpacity="0.3" />
          {/* neck + dropper cap */}
          <rect
            x={b.x - 6}
            y={226 - b.h - 9}
            width="12"
            height="9"
            fill={ACCENT}
            fillOpacity="0.4"
            stroke={ACCENT_DEEP}
            strokeOpacity="0.5"
          />
          <rect x={b.x - 10} y={226 - b.h - 19} width="20" height="10" rx="2.5" fill={CHARCOAL} />
          {/* label band with ruled lines, apothecary style */}
          <rect x={b.x - 15} y={226 - b.h * 0.62} width="30" height="16" fill={CERAMIC} opacity="0.9" />
          <line
            x1={b.x - 10}
            y1={226 - b.h * 0.62 + 6}
            x2={b.x + 10}
            y2={226 - b.h * 0.62 + 6}
            stroke={INK_SOFT}
            strokeWidth="1.2"
            opacity="0.6"
          />
          <line
            x1={b.x - 10}
            y1={226 - b.h * 0.62 + 10}
            x2={b.x + 4}
            y2={226 - b.h * 0.62 + 10}
            stroke={INK_SOFT}
            strokeWidth="1.2"
            opacity="0.4"
          />
        </g>
      ))}
      {/* a single falling drop */}
      <path d="M100 128 q4 6 0 9 q-4 -3 0 -9 Z" fill={ACCENT_DEEP} className="animate-ember-pulse" />
      <Shelf />
    </>
  );
}

const ART: Record<string, (props: { uid: string }) => JSX.Element> = {
  "volcano-diffuser": VolcanoArt,
  "wood-vase-diffuser": VaseArt,
  "h2o-bedside-diffuser": BedsideArt,
  "7-led-dome-diffuser": DomeLedArt,
  "essential-oil-kit": OilKitArt,
};

export interface ProductVisualProps {
  slug: string;
  name: string;
  ratio?: Ratio;
  className?: string;
  /** Hides the small "placeholder" chip, e.g. inside tiny cart thumbnails. */
  showLabel?: boolean;
  rings?: boolean;
}

export function ProductVisual({
  slug,
  name,
  ratio = "square",
  className,
  showLabel = true,
  rings = true,
}: ProductVisualProps) {
  const Art = ART[slug] ?? VolcanoArt;
  const uid = `pv-${slug}-${ratio}`;

  return (
    <div
      className={clsx(
        "relative isolate w-full overflow-hidden rounded-xl border border-line bg-bg-alt",
        RATIO_CLASS[ratio],
        className,
      )}
      role="img"
      aria-label={`${name} — placeholder illustration, product photography pending`}
    >
      {rings && <div aria-hidden className="mist-rings pointer-events-none absolute inset-0 scale-125" />}
      <svg
        viewBox="0 0 200 250"
        preserveAspectRatio="xMidYMid meet"
        className="absolute inset-0 h-full w-full"
        aria-hidden
      >
        <Art uid={uid} />
      </svg>

      {showLabel && (
        <span className="numeric absolute bottom-2 left-2 rounded-sm border border-line bg-surface/85 px-1.5 py-0.5 text-[0.5625rem] uppercase tracking-[0.14em] text-ink-soft">
          Placeholder
        </span>
      )}
    </div>
  );
}

/**
 * Renders real photography when it exists and placeholder art when it does not.
 * Every image slot in the site goes through this component, so switching to
 * real photos is purely a data change in src/lib/catalog.ts.
 */
export function ProductMedia({
  slug,
  name,
  images,
  index = 0,
  ratio = "square",
  className,
  showLabel = true,
  rings = true,
  priority = false,
}: ProductVisualProps & { images: string[]; index?: number; priority?: boolean }) {
  const src = images[index];
  if (!src) {
    return (
      <ProductVisual
        slug={slug}
        name={name}
        ratio={ratio}
        className={className}
        showLabel={showLabel}
        rings={rings}
      />
    );
  }

  return (
    <div
      className={clsx(
        "relative w-full overflow-hidden rounded-xl border border-line bg-bg-alt",
        RATIO_CLASS[ratio],
        className,
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- swap for next/image
          once the photo CDN hostname is registered in next.config.mjs */}
      <img
        src={src}
        alt={name}
        loading={priority ? "eager" : "lazy"}
        className="absolute inset-0 h-full w-full object-cover"
      />
    </div>
  );
}
