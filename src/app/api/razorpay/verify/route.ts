import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { isRazorpayConfigured, verifyPaymentSignature } from "@/lib/razorpay";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VerifySchema = z.object({
  orderId: z.string().min(1),
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  signature: z.string().min(1),
});

/**
 * POST /api/razorpay/verify
 *
 * Called by the Razorpay checkout handler after a successful payment. The
 * signature check is the only thing standing between a real payment and a
 * forged one, so an order is marked PAID *only* when it passes.
 *
 * NOTE: this path cannot run until RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are
 * set — without a secret there is nothing to verify against, and the route
 * refuses rather than optimistically marking the order paid.
 */
export async function POST(request: Request) {
  if (!isRazorpayConfigured()) {
    return NextResponse.json(
      { error: "Payments are not configured on this deployment." },
      { status: 503 },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Expected JSON." }, { status: 400 });
  }

  const parsed = VerifySchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: "Malformed verification payload." }, { status: 400 });
  }

  const { orderId, razorpayOrderId, razorpayPaymentId, signature } = parsed.data;

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) {
    return NextResponse.json({ error: "Unknown order." }, { status: 404 });
  }

  // The order id must match the one we created server-side, so a caller can't
  // present a signature from some unrelated payment.
  if (order.razorpayOrderId && order.razorpayOrderId !== razorpayOrderId) {
    return NextResponse.json({ error: "Payment does not belong to this order." }, { status: 400 });
  }

  const valid = verifyPaymentSignature({ razorpayOrderId, razorpayPaymentId, signature });

  await prisma.order.update({
    where: { id: order.id },
    data: {
      status: valid ? "PAID" : "FAILED",
      razorpayPaymentId: valid ? razorpayPaymentId : null,
      testMode: false,
    },
  });

  if (!valid) {
    console.error("[razorpay] signature mismatch for order", order.reference);
    return NextResponse.json({ error: "Signature verification failed." }, { status: 400 });
  }

  return NextResponse.json({ ok: true, reference: order.reference });
}
