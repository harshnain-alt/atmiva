import { clsx } from "@/lib/clsx";

/**
 * Loading placeholders. Every dynamic page is server-rendered per request, so
 * these are what a visitor on a slow 4G connection sees first — they mirror
 * the real layout's shape rather than showing a spinner.
 */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={clsx("animate-mist-drift rounded-lg bg-line/60", className)}
    />
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="hang-tag flex h-full flex-col overflow-hidden">
      <div className="px-3 pb-3 pt-7">
        <Skeleton className="aspect-square w-full rounded-xl" />
      </div>
      <div className="flex flex-col gap-3 border-t border-dashed border-line px-4 pb-5 pt-4">
        <Skeleton className="h-5 w-3/5" />
        <Skeleton className="h-3.5 w-4/5" />
        <Skeleton className="mt-2 h-9 w-28 rounded-full" />
      </div>
    </div>
  );
}

export function ProductGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, index) => (
        <ProductCardSkeleton key={index} />
      ))}
    </div>
  );
}

/** Announced to assistive tech so a screen reader isn't left in silence. */
export function LoadingAnnouncer({ label }: { label: string }) {
  return (
    <p role="status" aria-live="polite" className="sr-only">
      {label}
    </p>
  );
}
