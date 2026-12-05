import type { Metadata } from "next";

import { CheckoutForm } from "@/components/checkout-form";
import { isRazorpayConfigured } from "@/lib/razorpay";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Complete your Atmiva order.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default function CheckoutPage() {
  // Evaluated on the server so the secret never reaches the browser — only the
  // boolean does.
  const razorpayEnabled = isRazorpayConfigured();

  return (
    <section className="container-x py-10 lg:py-14">
      <h1 className="text-display-md text-ink">Checkout</h1>
      <p className="mt-3 max-w-lg text-[0.95rem] leading-relaxed text-ink-soft">
        Free delivery across India, usually three to six days depending on the city.
      </p>

      <div className="mt-9">
        <CheckoutForm razorpayEnabled={razorpayEnabled} />
      </div>
    </section>
  );
}
