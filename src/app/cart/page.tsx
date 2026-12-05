import type { Metadata } from "next";

import { CartView } from "@/components/cart-view";

export const metadata: Metadata = {
  title: "Your cart",
  description: "Review your Atmiva order before checkout.",
  robots: { index: false, follow: true },
};

export default function CartPage() {
  return (
    <section className="container-x py-10 lg:py-14">
      <h1 className="text-display-md text-ink">Your cart</h1>
      <p className="mt-3 max-w-lg text-[0.95rem] leading-relaxed text-ink-soft">
        Delivery is free across India. Oil kits ship in the same box as the diffuser.
      </p>

      <div className="mt-9">
        <CartView />
      </div>
    </section>
  );
}
