import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { verifyWebhookSignature } from "@/lib/razorpay";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/razorpay/webhook
 *
 * Server-to-server backstop for the browser handler in /api/razorpay/verify.
 * If a customer pays and then closes the tab before the handler fires, this is
 * what still marks the order PAID.
 *
 * TODO (setup): Razorpay Dashboard -> Settings -> Webhooks -> Add New Webhook
 *   URL:     https://<your-domain>/api/razorpay/webhook
 *   Events:  payment.captured, payment.failed
 *   Secret:  put the same value in RAZORPAY_WEBHOOK_SECRET
 *
 * Until that secret is set the route rejects everything — an unverified body is
 * just an anonymous POST, and must never be allowed to mark an order paid.
 */
export async function POST(request: Request) {
  if (!process.env.RAZORPAY_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Webhooks are not configured." }, { status: 503 });
  }

  const signature = request.headers.get("x-razorpay-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature header." }, { status: 400 });
  }

  // The signature is computed over the exact bytes, so read the body as text
  // and parse it only after the check passes.
  const rawBody = await request.text();

  if (!verifyWebhookSignature(rawBody, signature)) {
    console.error("[razorpay] webhook signature mismatch");
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  let event: {
    event?: string;
    payload?: { payment?: { entity?: { id?: string; order_id?: string } } };
  };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Malformed body." }, { status: 400 });
  }

  const payment = event.payload?.payment?.entity;
  const razorpayOrderId = payment?.order_id;

  if (!razorpayOrderId) {
    // Nothing to reconcile, but the delivery itself was valid — ack it so
    // Razorpay stops retrying.
    return NextResponse.json({ ok: true, ignored: event.event ?? "unknown" });
  }

  const order = await prisma.order.findFirst({ where: { razorpayOrderId } });
  if (!order) {
    console.warn("[razorpay] webhook for unknown order", razorpayOrderId);
    return NextResponse.json({ ok: true, ignored: "unknown order" });
  }

  // Never downgrade an order a human has already moved on (e.g. FULFILLED).
  if (order.status === "FULFILLED" || order.status === "CANCELLED") {
    return NextResponse.json({ ok: true, ignored: "terminal status" });
  }

  if (event.event === "payment.captured") {
    await prisma.order.update({
      where: { id: order.id },
      data: { status: "PAID", razorpayPaymentId: payment?.id ?? null, testMode: false },
    });
  } else if (event.event === "payment.failed") {
    await prisma.order.update({
      where: { id: order.id },
      data: { status: "FAILED", testMode: false },
    });
  }

  return NextResponse.json({ ok: true, reference: order.reference });
}
