import crypto from "node:crypto";

/**
 * Razorpay integration point.
 *
 * Implemented against the Razorpay REST API with fetch + HTTP Basic auth, so
 * there is no SDK dependency to install. Everything here is a no-op until real
 * keys are present in the environment.
 *
 * TODO (go-live checklist):
 *   1. Sign up at https://dashboard.razorpay.com and complete KYC.
 *   2. Settings -> API Keys -> Generate Test Key.
 *   3. Put the key id/secret in .env as RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET,
 *      and the key id again as NEXT_PUBLIC_RAZORPAY_KEY_ID (the browser needs
 *      it to open the checkout modal).
 *   4. Load https://checkout.razorpay.com/v1/checkout.js on /checkout and call
 *      `new window.Razorpay({ key, order_id, amount, ... }).open()` with the
 *      `razorpayOrderId` this module returns. See src/app/checkout/page.tsx.
 *   5. POST the handler response to /api/razorpay/verify, which already
 *      implements the HMAC signature check below.
 *   6. Swap the test key for a live key and flip the account to Live mode.
 */

const RAZORPAY_API = "https://api.razorpay.com/v1";

export function isRazorpayConfigured(): boolean {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

export interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
  status: string;
}

/**
 * Creates a Razorpay order for `amountInr` rupees.
 * Returns null when keys are absent — the caller then records the order in the
 * database with status SANDBOX_PENDING and shows the test-mode notice.
 */
export async function createRazorpayOrder(input: {
  amountInr: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<RazorpayOrder | null> {
  if (!isRazorpayConfigured()) return null;

  const auth = Buffer.from(
    `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`,
  ).toString("base64");

  const response = await fetch(`${RAZORPAY_API}/orders`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      // Razorpay amounts are in paise.
      amount: Math.round(input.amountInr * 100),
      currency: "INR",
      receipt: input.receipt,
      notes: input.notes ?? {},
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Razorpay order creation failed (${response.status}): ${body}`);
  }

  return (await response.json()) as RazorpayOrder;
}

/**
 * Verifies the `razorpay_signature` returned by the checkout modal.
 * signature === HMAC_SHA256(order_id + "|" + payment_id, key_secret)
 */
export function verifyPaymentSignature(input: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  signature: string;
}): boolean {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${input.razorpayOrderId}|${input.razorpayPaymentId}`)
    .digest("hex");

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(input.signature, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** Verifies an incoming Razorpay webhook body against RAZORPAY_WEBHOOK_SECRET. */
export function verifyWebhookSignature(rawBody: string, signature: string): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
