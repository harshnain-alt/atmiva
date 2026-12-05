import { NextResponse } from "next/server";
import { z } from "zod";

import { makeOrderReference } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { resolveCartLines } from "@/lib/products";
import { createRazorpayOrder, isRazorpayConfigured } from "@/lib/razorpay";
import { SITE } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OrderSchema = z.object({
  customerName: z.string().trim().min(1, "Name is required.").max(90),
  phone: z
    .string()
    .trim()
    .regex(/^(\+?91[-\s]?|0)?[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
  email: z.string().trim().email("Enter a valid email address.").max(120),
  addressLine1: z.string().trim().min(1, "Address is required.").max(140),
  addressLine2: z.string().trim().max(140).optional().or(z.literal("")),
  city: z.string().trim().min(1, "City is required.").max(60),
  state: z.string().trim().min(1, "Select a state.").max(60),
  pincode: z.string().trim().regex(/^[1-9]\d{5}$/, "Enter a valid 6-digit PIN code."),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
  lines: z
    .array(
      z.object({
        slug: z.string().trim().min(1),
        quantity: z.number().int().min(1).max(20),
      }),
    )
    .min(1, "Your cart is empty."),
});

/**
 * POST /api/orders
 *
 * Writes the order to the database in every case — including sandbox mode —
 * so a founder always has the customer's contact details and can fulfil
 * manually while payments are still being wired up.
 *
 * Prices are never taken from the request body. Only slug + quantity is
 * accepted; the unit price is re-read server-side.
 */
export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Expected JSON." }, { status: 400 });
  }

  const parsed = OrderSchema.safeParse(payload);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return NextResponse.json({ error: first?.message ?? "Check the form and try again." }, { status: 400 });
  }

  const input = parsed.data;
  const resolved = await resolveCartLines(input.lines);

  if (resolved.length === 0) {
    return NextResponse.json(
      { error: "None of those products are available any more." },
      { status: 400 },
    );
  }

  const subtotalInr = resolved.reduce(
    (sum, line) => sum + line.product.priceInr * line.quantity,
    0,
  );
  const shippingInr = SITE.shippingInr;
  const totalInr = subtotalInr + shippingInr;
  const testMode = !isRazorpayConfigured();

  try {
    // Products must exist as real rows to satisfy the OrderItem foreign key.
    // In catalogue-fallback mode the ids are synthetic ("catalog:<slug>"), so
    // resolve each one to a persisted row first, creating it if necessary.
    const productIds = new Map<string, string>();
    for (const line of resolved) {
      const row = await prisma.product.upsert({
        where: { slug: line.product.slug },
        update: {},
        create: {
          slug: line.product.slug,
          name: line.product.name,
          kind: line.product.kind,
          sizeMl: line.product.sizeMl,
          priceInr: line.product.priceInr,
          tagline: line.product.tagline,
          description: line.product.description,
          images: JSON.stringify(line.product.images),
          highlights: JSON.stringify(line.product.highlights),
          sortOrder: line.product.sortOrder,
        },
        select: { id: true },
      });
      productIds.set(line.product.slug, row.id);
    }

    const order = await prisma.order.create({
      data: {
        reference: makeOrderReference(),
        customerName: input.customerName,
        phone: input.phone,
        email: input.email,
        addressLine1: input.addressLine1,
        addressLine2: input.addressLine2 || null,
        city: input.city,
        state: input.state,
        pincode: input.pincode,
        notes: input.notes || null,
        status: testMode ? "SANDBOX_PENDING" : "PENDING",
        testMode,
        subtotalInr,
        shippingInr,
        totalInr,
        items: {
          create: resolved.map((line) => ({
            productId: productIds.get(line.product.slug)!,
            productName: line.product.name,
            quantity: line.quantity,
            unitPriceInr: line.product.priceInr,
          })),
        },
      },
      select: { id: true, reference: true },
    });

    // ---------------------------------------------------------------------
    // Payment. Returns null in sandbox mode, so the client skips the modal.
    // ---------------------------------------------------------------------
    let razorpayOrderId: string | null = null;
    if (!testMode) {
      try {
        const razorpayOrder = await createRazorpayOrder({
          amountInr: totalInr,
          receipt: order.reference,
          notes: { reference: order.reference, city: input.city },
        });
        razorpayOrderId = razorpayOrder?.id ?? null;
        if (razorpayOrderId) {
          await prisma.order.update({ where: { id: order.id }, data: { razorpayOrderId } });
        }
      } catch (error) {
        // The order row is already saved; surface the failure without losing it.
        console.error("[orders] Razorpay order creation failed", error);
        await prisma.order.update({ where: { id: order.id }, data: { status: "FAILED" } });
        return NextResponse.json(
          {
            error:
              "We saved your order but couldn't start the payment. We'll message you with a payment link.",
            reference: order.reference,
          },
          { status: 502 },
        );
      }
    }

    return NextResponse.json({
      ok: true,
      orderId: order.id,
      reference: order.reference,
      amountInr: totalInr,
      testMode,
      razorpayOrderId,
    });
  } catch (error) {
    console.error("[orders] create failed", error);
    return NextResponse.json(
      { error: "We couldn't record that order. Try again, or message us on WhatsApp." },
      { status: 500 },
    );
  }
}
