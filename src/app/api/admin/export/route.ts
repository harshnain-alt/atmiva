import { NextResponse } from "next/server";

import { isAdminRequestAuthenticated } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** RFC 4180 escaping, plus a leading apostrophe guard against CSV injection. */
function csvCell(value: unknown): string {
  let text = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  if (/[",\r\n]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
}

function toCsv(headers: string[], rows: unknown[][]): string {
  return [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
}

/**
 * GET /api/admin/export?type=waitlist|orders
 * Streams a CSV the founder can open in Sheets or import into a courier tool.
 */
export async function GET(request: Request) {
  if (!isAdminRequestAuthenticated()) {
    return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  }

  const type = new URL(request.url).searchParams.get("type") ?? "waitlist";
  const stamp = new Date().toISOString().slice(0, 10);

  if (type === "orders") {
    const orders = await prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      include: { items: true },
    });

    const csv = toCsv(
      [
        "reference",
        "placed_at",
        "status",
        "test_mode",
        "customer_name",
        "phone",
        "email",
        "address_line_1",
        "address_line_2",
        "city",
        "state",
        "pincode",
        "items",
        "subtotal_inr",
        "shipping_inr",
        "total_inr",
        "notes",
        "razorpay_order_id",
        "razorpay_payment_id",
      ],
      orders.map((order) => [
        order.reference,
        order.createdAt.toISOString(),
        order.status,
        order.testMode ? "yes" : "no",
        order.customerName,
        order.phone,
        order.email,
        order.addressLine1,
        order.addressLine2 ?? "",
        order.city,
        order.state,
        order.pincode,
        order.items.map((item) => `${item.productName} x${item.quantity}`).join(" | "),
        order.subtotalInr,
        order.shippingInr,
        order.totalInr,
        order.notes ?? "",
        order.razorpayOrderId ?? "",
        order.razorpayPaymentId ?? "",
      ]),
    );

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="atmiva-orders-${stamp}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }

  const signups = await prisma.waitlistSignup.findMany({ orderBy: { createdAt: "desc" } });

  const csv = toCsv(
    ["joined_at", "name", "contact", "city", "interested_sku", "purpose", "source"],
    signups.map((signup) => [
      signup.createdAt.toISOString(),
      signup.name,
      signup.contact,
      signup.city,
      signup.interestedSku,
      signup.purpose,
      signup.source,
    ]),
  );

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="atmiva-waitlist-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
