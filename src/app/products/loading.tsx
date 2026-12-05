import { LoadingAnnouncer, ProductGridSkeleton, Skeleton } from "@/components/skeleton";

export default function ProductsLoading() {
  return (
    <>
      <LoadingAnnouncer label="Loading the range" />
      <section className="border-b border-line">
        <div className="container-x py-12 lg:py-16">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="mt-5 h-12 w-full max-w-2xl" />
          <Skeleton className="mt-3 h-12 w-4/5 max-w-xl" />
          <Skeleton className="mt-6 h-4 w-full max-w-lg" />
        </div>
      </section>
      <section className="container-x py-10 lg:py-14">
        <Skeleton className="h-28 w-full rounded-2xl" />
        <div className="mt-11">
          <ProductGridSkeleton />
        </div>
      </section>
    </>
  );
}
