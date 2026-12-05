import type { Metadata } from "next";
import Link from "next/link";
import { revalidatePath } from "next/cache";

import { AdminLogin } from "@/components/admin-login";
import { isAdminRequestAuthenticated } from "@/lib/admin-auth";
import { formatDateTimeIst, formatInr } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { clsx } from "@/lib/clsx";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false, nocache: true },
};

export const dynamic = "force-dynamic";

type Tab = "waitlist" | "orders";

const WAITLIST_SORTS = {
  createdAt: "Joined",
  name: "Name",
  city: "City",
  interestedSku: "Interested in",
  purpose: "Purpose",
} as const;

const ORDER_SORTS = {
  createdAt: "Placed",
  totalInr: "Total",
  status: "Status",
  city: "City",
} as const;

const ORDER_STATUSES = [
  "SANDBOX_PENDING",
  "PENDING",
  "PAID",
  "FULFILLED",
  "CANCELLED",
  "FAILED",
] as const;

/** Server action: mark an order shipped/cancelled without leaving the table. */
async function updateOrderStatus(formData: FormData) {
  "use server";

  if (!isAdminRequestAuthenticated()) return;

  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!id || !ORDER_STATUSES.includes(status as (typeof ORDER_STATUSES)[number])) return;

  await prisma.order.update({ where: { id }, data: { status } });
  revalidatePath("/admin");
}

function ariaSort(active: boolean, dir: string): "ascending" | "descending" | "none" {
  if (!active) return "none";
  return dir === "asc" ? "ascending" : "descending";
}

function SortLink({
  tab,
  column,
  label,
  activeSort,
  activeDir,
}: {
  tab: Tab;
  column: string;
  label: string;
  activeSort: string;
  activeDir: string;
}) {
  const active = activeSort === column;
  const nextDir = active && activeDir === "desc" ? "asc" : "desc";
  return (
    <Link
      href={`/admin?tab=${tab}&sort=${column}&dir=${nextDir}`}
      className={clsx(
        "inline-flex items-center gap-1 whitespace-nowrap",
        active ? "text-ink" : "text-ink-soft hover:text-ink",
      )}
    >
      {label}
      <span aria-hidden className={active ? "opacity-100" : "opacity-30"}>
        {active && activeDir === "asc" ? "▲" : "▼"}
      </span>
    </Link>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-line bg-surface px-4 py-4">
      <div aria-hidden className="mist-rings absolute -right-8 -top-8 h-24 w-24" />
      <p className="numeric relative text-[1.6rem] font-semibold leading-none text-ink">{value}</p>
      <p className="numeric relative mt-2 text-[0.625rem] uppercase tracking-[0.14em] text-ink-soft">
        {label}
      </p>
    </div>
  );
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: { tab?: string; sort?: string; dir?: string };
}) {
  if (!isAdminRequestAuthenticated()) {
    return (
      <div className="container-x">
        <AdminLogin configured={Boolean(process.env.ADMIN_PASSWORD)} />
      </div>
    );
  }

  const tab: Tab = searchParams.tab === "orders" ? "orders" : "waitlist";
  const dir: "asc" | "desc" = searchParams.dir === "asc" ? "asc" : "desc";
  const sortKeys = tab === "orders" ? ORDER_SORTS : WAITLIST_SORTS;
  const sort = (searchParams.sort && searchParams.sort in sortKeys ? searchParams.sort : "createdAt") as string;

  const [signups, orders, totals] = await Promise.all([
    prisma.waitlistSignup.findMany({
      orderBy: tab === "waitlist" ? { [sort]: dir } : { createdAt: "desc" },
      take: 500,
    }),
    prisma.order.findMany({
      orderBy: tab === "orders" ? { [sort]: dir } : { createdAt: "desc" },
      include: { items: true },
      take: 500,
    }),
    prisma.order.aggregate({ _sum: { totalInr: true }, where: { status: { in: ["PAID", "FULFILLED"] } } }),
  ]);

  const giftShare = signups.length
    ? Math.round((signups.filter((s) => s.purpose === "gift").length / signups.length) * 100)
    : 0;

  return (
    <div className="container-x py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Atmiva</p>
          <h1 className="mt-2 font-display text-[2rem] font-semibold text-ink">Dashboard</h1>
        </div>
        <form action="/api/admin/logout" method="post">
          <button type="submit" className="btn-outline px-4 py-2 text-[0.8rem]">
            Sign out
          </button>
        </form>
      </header>

      <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Waitlist signups" value={String(signups.length)} />
        <StatCard label="Orders" value={String(orders.length)} />
        <StatCard label="Paid revenue" value={formatInr(totals._sum.totalInr ?? 0)} />
        <StatCard label="Buying as a gift" value={`${giftShare}%`} />
      </div>

      <nav aria-label="Dashboard sections" className="mt-9 flex flex-wrap items-center gap-2 border-b border-line">
        {(["waitlist", "orders"] as Tab[]).map((key) => (
          <Link
            key={key}
            href={`/admin?tab=${key}`}
            aria-current={tab === key ? "page" : undefined}
            className={clsx(
              "-mb-px border-b-2 px-3 py-2.5 text-[0.9rem] capitalize transition-colors",
              tab === key
                ? "border-accent-deep text-ink"
                : "border-transparent text-ink-soft hover:text-ink",
            )}
          >
            {key}
          </Link>
        ))}

        <a
          href={`/api/admin/export?type=${tab}`}
          className="btn-outline ml-auto mb-2 px-4 py-2 text-[0.8rem]"
          download
        >
          Export {tab} CSV
        </a>
      </nav>

      {/* ---------------------------------------------------------------- */}
      {tab === "waitlist" ? (
        <section aria-labelledby="waitlist-heading" className="mt-6">
          <h2 id="waitlist-heading" className="sr-only">
            Waitlist signups
          </h2>

          {signups.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-line bg-surface p-10 text-center text-ink-soft">
              No signups yet. The counter on the home page reads from this table.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-line">
              <table className="w-full min-w-[46rem] border-collapse bg-surface text-left">
                <thead>
                  <tr className="border-b border-line">
                    {Object.entries(WAITLIST_SORTS).map(([column, label]) => (
                      <th
                        key={column}
                        scope="col"
                        aria-sort={ariaSort(sort === column, dir)}
                        className="numeric px-4 py-3 text-[0.65rem] uppercase tracking-[0.14em]"
                      >
                        <SortLink tab="waitlist" column={column} label={label} activeSort={sort} activeDir={dir} />
                      </th>
                    ))}
                    <th scope="col" className="numeric px-4 py-3 text-[0.65rem] uppercase tracking-[0.14em] text-ink-soft">
                      Contact
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {signups.map((signup) => (
                    <tr key={signup.id} className="border-b border-line last:border-0">
                      <td className="numeric whitespace-nowrap px-4 py-3 text-[0.82rem] text-ink-soft">
                        {formatDateTimeIst(signup.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-[0.9rem] font-medium text-ink">{signup.name}</td>
                      <td className="px-4 py-3 text-[0.9rem] text-ink">{signup.city}</td>
                      <td className="numeric px-4 py-3 text-[0.8rem] text-ink-soft">{signup.interestedSku}</td>
                      <td className="px-4 py-3">
                        <span
                          className={clsx(
                            "numeric rounded-full border px-2 py-0.5 text-[0.65rem] uppercase tracking-[0.1em]",
                            signup.purpose === "gift"
                              ? "border-accent-deep/40 bg-accent-soft text-[rgb(var(--c-on-accent-soft))]"
                              : "border-line text-ink-soft",
                          )}
                        >
                          {signup.purpose}
                        </span>
                      </td>
                      <td className="numeric px-4 py-3 text-[0.82rem] text-ink">{signup.contact}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        <section aria-labelledby="orders-heading" className="mt-6">
          <h2 id="orders-heading" className="sr-only">
            Orders
          </h2>

          {orders.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-line bg-surface p-10 text-center text-ink-soft">
              No orders yet. Checkout writes here even while payments are in sandbox mode.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-line">
              <table className="w-full min-w-[62rem] border-collapse bg-surface text-left">
                <thead>
                  <tr className="border-b border-line">
                    <th scope="col" className="numeric px-4 py-3 text-[0.65rem] uppercase tracking-[0.14em] text-ink-soft">
                      Ref
                    </th>
                    {Object.entries(ORDER_SORTS).map(([column, label]) => (
                      <th
                        key={column}
                        scope="col"
                        aria-sort={ariaSort(sort === column, dir)}
                        className="numeric px-4 py-3 text-[0.65rem] uppercase tracking-[0.14em]"
                      >
                        <SortLink tab="orders" column={column} label={label} activeSort={sort} activeDir={dir} />
                      </th>
                    ))}
                    <th scope="col" className="numeric px-4 py-3 text-[0.65rem] uppercase tracking-[0.14em] text-ink-soft">
                      Items
                    </th>
                    <th scope="col" className="numeric px-4 py-3 text-[0.65rem] uppercase tracking-[0.14em] text-ink-soft">
                      Customer
                    </th>
                    <th scope="col" className="numeric px-4 py-3 text-[0.65rem] uppercase tracking-[0.14em] text-ink-soft">
                      Ship to
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id} className="border-b border-line align-top last:border-0">
                      <td className="numeric whitespace-nowrap px-4 py-3 text-[0.82rem] font-semibold text-ink">
                        {order.reference}
                        {order.testMode && (
                          <span className="mt-1 block text-[0.6rem] uppercase tracking-[0.1em] text-[rgb(var(--c-accent-deep))]">
                            test
                          </span>
                        )}
                      </td>
                      <td className="numeric whitespace-nowrap px-4 py-3 text-[0.82rem] text-ink-soft">
                        {formatDateTimeIst(order.createdAt)}
                      </td>
                      <td className="numeric whitespace-nowrap px-4 py-3 text-[0.9rem] font-semibold text-ink">
                        {formatInr(order.totalInr)}
                      </td>
                      <td className="px-4 py-3">
                        {/* Inline status change — the one write a founder needs
                            from this table on day one. */}
                        <form action={updateOrderStatus} className="flex items-center gap-2">
                          <input type="hidden" name="id" value={order.id} />
                          <label className="sr-only" htmlFor={`status-${order.id}`}>
                            Status for {order.reference}
                          </label>
                          <select
                            id={`status-${order.id}`}
                            name="status"
                            defaultValue={order.status}
                            className="field numeric w-[10.5rem] px-2 py-1.5 text-[0.72rem]"
                          >
                            {ORDER_STATUSES.map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>
                          <button type="submit" className="btn-outline px-3 py-1.5 text-[0.7rem]">
                            Save
                          </button>
                        </form>
                      </td>
                      <td className="px-4 py-3 text-[0.85rem] text-ink">{order.city}</td>
                      <td className="px-4 py-3 text-[0.82rem] leading-relaxed text-ink">
                        {order.items.map((item) => (
                          <span key={item.id} className="block whitespace-nowrap">
                            {item.productName} <span className="numeric text-ink-soft">×{item.quantity}</span>
                          </span>
                        ))}
                      </td>
                      <td className="px-4 py-3 text-[0.82rem] leading-relaxed text-ink">
                        {order.customerName}
                        <br />
                        <a href={`tel:${order.phone}`} className="numeric text-ink-soft underline underline-offset-2">
                          {order.phone}
                        </a>
                        <br />
                        <a href={`mailto:${order.email}`} className="text-ink-soft underline underline-offset-2">
                          {order.email}
                        </a>
                      </td>
                      <td className="px-4 py-3 text-[0.8rem] leading-relaxed text-ink-soft">
                        {order.addressLine1}
                        {order.addressLine2 ? `, ${order.addressLine2}` : ""}
                        <br />
                        {order.city}, {order.state} <span className="numeric">{order.pincode}</span>
                        {order.notes && (
                          <>
                            <br />
                            <span className="text-ink">Note: {order.notes}</span>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <p className="numeric mt-6 text-[0.7rem] uppercase tracking-[0.14em] text-ink-soft">
        Showing the 500 most recent rows · export for the full set
      </p>
    </div>
  );
}
