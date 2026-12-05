"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // TODO: forward to Sentry / Axiom once error reporting is set up.
    console.error(error);
  }, [error]);

  return (
    <section className="container-x py-24 text-center">
      <div className="mx-auto max-w-md">
        <p className="numeric text-[0.7rem] uppercase tracking-[0.18em] text-ink-soft">Error</p>
        <h1 className="mt-4 text-display-md text-ink text-balance">Something went wrong.</h1>
        <p className="mt-4 text-[0.98rem] leading-relaxed text-ink-soft">
          If this page is the checkout, nothing was charged. Try again, or message us and
          we&rsquo;ll take the order by hand.
        </p>
        {error.digest && (
          <p className="numeric mt-3 text-[0.75rem] text-ink-soft">Reference: {error.digest}</p>
        )}
        <button type="button" onClick={reset} className="btn-primary mt-8">
          Try again
        </button>
      </div>
    </section>
  );
}
