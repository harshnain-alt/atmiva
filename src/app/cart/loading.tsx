import { LoadingAnnouncer, Skeleton } from "@/components/skeleton";

export default function CartLoading() {
  return (
    <section className="container-x py-10 lg:py-14">
      <LoadingAnnouncer label="Loading your cart" />
      <Skeleton className="h-10 w-48" />
      <div className="mt-9 grid gap-8 lg:grid-cols-[1.35fr_0.65fr] lg:gap-12">
        <div className="space-y-4">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="h-28 w-full rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
    </section>
  );
}
