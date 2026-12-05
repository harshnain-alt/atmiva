import { clsx } from "@/lib/clsx";

/**
 * Candles vs aerosol/gel sprays vs Atmiva.
 *
 * Rendered as three aligned definition lists rather than a <table>, because a
 * four-row table does not survive a 360px screen and this comparison is the
 * single most important thing an Instagram visitor reads.
 */

interface Column {
  key: string;
  label: string;
  price: string;
  lifespan: string;
  risk: string;
  running: string;
  verdict: string;
}

const COLUMNS: Column[] = [
  {
    key: "candles",
    label: "Scented candles",
    price: "₹400–900",
    lifespan: "Gone in a weekend of burning",
    risk: "Open flame you can't leave alone",
    running: "Buy the whole thing again",
    verdict: "Nice while it lasts. Then it's wax.",
  },
  {
    key: "sprays",
    label: "Aerosol / gel sprays",
    price: "₹150–250",
    lifespan: "Empty in 2–4 weeks",
    risk: "Chemical mist in a shared room",
    running: "A new can, every month",
    verdict: "Cheap each time. Endlessly each time.",
  },
  {
    key: "atmiva",
    label: "Atmiva diffuser",
    price: "₹749–1,500 once",
    lifespan: "Reusable hardware",
    risk: "No flame, no propellant",
    running: "About ₹30 an oil refill",
    verdict: "Buy the hardware once, refill the smell.",
  },
];

const ROWS = [
  { key: "price", label: "What you pay" },
  { key: "lifespan", label: "How long it lasts" },
  { key: "risk", label: "In a shared room" },
  { key: "running", label: "To keep it going" },
] as const;

export function CompareBlock({ className, heading = true }: { className?: string; heading?: boolean }) {
  return (
    <div className={className}>
      {heading && (
        <>
          <p className="eyebrow">The honest comparison</p>
          <h2 className="mt-3 max-w-2xl text-display-md text-ink text-balance">
            Three ways to make a rented room smell like yours.
          </h2>
          <p className="mt-4 max-w-xl text-[1rem] leading-relaxed text-ink-soft text-pretty">
            Two of them you buy again every few weeks. One of them you buy once and then keep
            feeding a ₹30 bottle of oil.
          </p>
        </>
      )}

      <div className={clsx("grid gap-4 sm:grid-cols-2 lg:grid-cols-3", heading && "mt-9")}>
        {COLUMNS.map((column) => {
          const isUs = column.key === "atmiva";
          return (
            <div
              key={column.key}
              className={clsx(
                "flex flex-col rounded-2xl border p-5",
                isUs
                  ? "border-accent-deep/45 bg-surface shadow-lift sm:col-span-2 lg:col-span-1"
                  : "border-line bg-bg-alt/60",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className={clsx("font-display text-[1.15rem] font-semibold", isUs ? "text-accent-deep" : "text-ink")}>
                  {column.label}
                </h3>
                {isUs && (
                  <span className="numeric rounded-full border border-accent-deep/40 bg-accent-soft px-2 py-0.5 text-[0.625rem] uppercase tracking-[0.14em] text-[rgb(var(--c-on-accent-soft))]">
                    Ours
                  </span>
                )}
              </div>

              <dl className="mt-4 space-y-3.5">
                {ROWS.map((row) => (
                  <div key={row.key} className="grid grid-cols-[7.5rem_1fr] gap-3 border-t border-line pt-3 first:border-0 first:pt-0">
                    <dt className="eyebrow leading-snug">{row.label}</dt>
                    <dd
                      className={clsx(
                        "text-[0.9rem] leading-snug text-ink",
                        row.key === "price" && "numeric font-medium",
                      )}
                    >
                      {column[row.key]}
                    </dd>
                  </div>
                ))}
              </dl>

              <p
                className={clsx(
                  "mt-5 border-t border-line pt-4 font-display text-[0.95rem] italic",
                  isUs ? "text-ink" : "text-ink-soft",
                )}
              >
                {column.verdict}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
