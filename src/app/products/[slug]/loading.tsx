import { LoadingAnnouncer, Skeleton } from "@/components/skeleton";

export default function ProductLoading() {
  return (
    <>
      <LoadingAnnouncer label="Loading this product" />
      <section className="container-x grid gap-10 py-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16 lg:py-14">
        <div>
          <Skeleton className="aspect-[4/5] w-full rounded-xl" />
          <div className="mt-3 grid grid-cols-3 gap-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="aspect-square w-full rounded-xl" />
            ))}
          </div>
        </div>
        <div>
          <Skeleton className="h-3 w-20" />
          <Skeleton className="mt-5 h-11 w-4/5" />
          <Skeleton className="mt-4 h-5 w-2/5" />
          <Skeleton className="mt-7 h-8 w-32" />
          <Skeleton className="mt-7 h-12 w-56 rounded-full" />
          <div className="mt-10 space-y-3">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-4 w-full" />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
