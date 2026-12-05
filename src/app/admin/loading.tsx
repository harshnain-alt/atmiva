import { LoadingAnnouncer, Skeleton } from "@/components/skeleton";

export default function AdminLoading() {
  return (
    <div className="container-x py-10">
      <LoadingAnnouncer label="Loading the dashboard" />
      <Skeleton className="h-3 w-16" />
      <Skeleton className="mt-4 h-10 w-52" />
      <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24 w-full rounded-xl" />
        ))}
      </div>
      <Skeleton className="mt-9 h-11 w-full rounded-lg" />
      <Skeleton className="mt-6 h-72 w-full rounded-2xl" />
    </div>
  );
}
