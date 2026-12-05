import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { formatDateTimeIst, formatInr } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Order received",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const STATUS_COPY: Record<string, { label: string; body: string }> = {
  SANDBOX_PENDING: {
    label: "Recorded — sandbox mode",
    body: "No payment was created and nothing has been charged. This store is running without live payment keys, so your order has been saved as a test order. If you placed this expecting to pay, message us and we'll sort it out directly.",
  },
  PENDING: {
    label: "Awaiting payment",
    body: "We've recorded your order and are waiting for the payment to confirm. If you closed the payment window, message us and we'll send a fresh link.",
  },
  PAID: {
    label: "Payment confirmed",
    body: "Payment received. We'll message you on WhatsApp when it ships.",
  },
  FAILED: {
    label: "Payment failed",
    body: "The payment didn't go through. Nothing was charged. Message us and we'll send a fresh link.",
  },
};

export default async function ConfirmationPage({ params }: { params: { reference: string } }) {
  const order = await prisma.order
    .findUnique({
      where: { reference: params.reference.toUpperCase() },
      include: { items: true },
    })
    .catch(() => null);

  if (!order) notFound();

  const status = STATUS_COPY[order.status] ?? {
    label: order.status,
    body: "We'll be in touch about this order.",
  };

  return (
    <section className="container-x py-12 lg:py-16">
      <div className="mx-auto max-w-2xl">
        <div className="relative isolate">
          <div aria-hidden className="mist-rings absolute inset-x-0 -inset-y-12 -z-10" />
          <p className="eyebrow">Order received</p>
          <h1 className="mt-3 text-display-md text-ink text-balance">
            Thanks, {order.customerName.split(" ")[0]}.
          </h1>
          <p className="numeric mt-4 inline-block rounded-full border border-line bg-surface px-4 py-2 text-[0.95rem] font-semibold tracking-[0.1em] text-ink">
            {order.reference}
          </p>
        </div>

        {order.testMode && (
          <div className="mt-7 rounded-xl border border-accent-deep/45 bg-accent-soft/50 p-4">
            <p className="numeric text-[0.7rem] uppercase tracking-[0.16em] text-[rgb(var(--c-on-accent-soft))]">
              Test order — no payment taken
            </p>
            <p className="mt-2 text-[0.9rem] leading-relaxed text-ink">
              This store is in sandbox mode. Your details are saved, but no payment was created,
              charged or captured.
            </p>
          </div>
        )}

        <div className="mt-7 card p-5 sm:p-6">
          <dl className="space-y-3 text-[0.92rem]">
            <div className="flex flex-wrap justify-between gap-2 border-b border-line pb-3">
              <dt className="text-ink-soft">Status</dt>
              <dd className="font-medium text-ink">{status.label}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2 border-b border-line pb-3">
              <dt className="text-ink-soft">Placed</dt>
              <dd className="numeric text-ink">{formatDateTimeIst(order.createdAt)}</dd>
            </div>
            <div className="border-b border-line pb-3">
              <dt className="text-ink-soft">Shipping to</dt>
              <dd className="mt-1 leading-relaxed text-ink">
                {order.customerName}
                <br />
                {order.addressLine1}
                {order.addressLine2 && (
                  <>
                    <br />
                    {order.addressLine2}
                  </>
                )}
                <br />
                {order.city}, {order.state} <span className="numeric">{order.pincode}</span>
                <br />
                <span className="numeric text-ink-soft">{order.phone}</span>
              </dd>
            </div>
          </dl>

          <h2 className="mt-6 eyebrow">Items</h2>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-4 py-3">
                <span className="text-[0.92rem] text-ink">
                  {item.productName}{" "}
                  <span className="numeric text-ink-soft">×{item.quantity}</span>
                </span>
                <span className="numeric text-[0.92rem] font-semibold text-ink">
                  {formatInr(item.unitPriceInr * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex justify-between gap-4">
            <span className="font-display text-[1.1rem] font-semibold text-ink">Total</span>
            <span className="numeric text-[1.2rem] font-semibold text-ink">
              {formatInr(order.totalInr)}
            </span>
          </div>
        </div>

        <p className="mt-6 text-[0.95rem] leading-relaxed text-ink-soft text-pretty">{status.body}</p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/products" className="btn-outline">
            Keep browsing
          </Link>
          <a href={SITE.whatsapp} className="btn-primary" rel="noreferrer">
            Message us about this order
          </a>
        </div>
      </div>
    </section>
  );
}
