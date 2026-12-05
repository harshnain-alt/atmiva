import Link from "next/link";

export default function NotFound() {
  return (
    <section className="container-x py-24 text-center">
      <div className="relative isolate mx-auto max-w-md">
        <div aria-hidden className="mist-rings absolute inset-x-0 -inset-y-16 -z-10" />
        <p className="numeric text-[0.7rem] uppercase tracking-[0.18em] text-ink-soft">404</p>
        <h1 className="mt-4 text-display-md text-ink text-balance">
          Nothing at this address.
        </h1>
        <p className="mt-4 text-[0.98rem] leading-relaxed text-ink-soft">
          The page evaporated, or never existed. The diffusers are still where you left them.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/products" className="btn-primary">
            Shop the range
          </Link>
          <Link href="/" className="btn-outline">
            Back home
          </Link>
        </div>
      </div>
    </section>
  );
}
