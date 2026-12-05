"use client";

import { useEffect, useId, useState } from "react";

interface Option {
  slug: string;
  name: string;
}

type Status = "idle" | "submitting" | "done" | "error";

export function WaitlistForm({
  options,
  initialCount,
}: {
  options: Option[];
  /** Server-rendered so the count is correct before JS loads. */
  initialCount: number;
}) {
  const id = useId();
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const [count, setCount] = useState(initialCount);

  // Refresh the count on mount: the page itself may have been served from cache.
  useEffect(() => {
    let cancelled = false;
    fetch("/api/waitlist", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data && typeof data.count === "number") setCount(data.count);
      })
      .catch(() => {
        /* keep the server-rendered count */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());

    setStatus("submitting");
    setMessage("");

    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        setStatus("error");
        setMessage(payload.error ?? "Something went wrong. Try again in a moment.");
        return;
      }

      if (typeof payload.count === "number") setCount(payload.count);
      setStatus("done");
      setMessage("You're on the list. We'll message you before the next drop.");
      form.reset();
    } catch {
      setStatus("error");
      setMessage("Couldn't reach the server. Check your connection and try again.");
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.15fr] lg:gap-14">
      <div>
        <p className="eyebrow">Waitlist</p>
        <h2 className="mt-3 text-display-md text-ink text-balance">
          Batches are small. The list goes first.
        </h2>
        <p className="mt-4 text-[1rem] leading-relaxed text-ink-soft text-pretty">
          We make these in small runs and sell most of them at campus flea markets before the site
          restocks. Leave a number or an email and we&rsquo;ll tell you when the next batch lands —
          and set one aside if you&rsquo;re buying it as a gift.
        </p>

        {/* Live signup count, mist rings behind the number. */}
        <div className="relative mt-9 inline-flex items-center gap-4">
          <div aria-hidden className="mist-rings absolute -inset-8" />
          <span className="numeric relative text-[2.75rem] font-semibold leading-none text-accent-deep">
            {count.toLocaleString("en-IN")}
          </span>
          <span className="relative max-w-[10rem] text-[0.85rem] leading-snug text-ink-soft">
            {count === 1 ? "person is" : "people are"} waiting on the next batch
          </span>
        </div>
      </div>

      <form onSubmit={onSubmit} className="card p-5 sm:p-7" noValidate={false}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-1">
            <label htmlFor={`${id}-name`} className="field-label">
              Name
            </label>
            <input
              id={`${id}-name`}
              name="name"
              required
              maxLength={80}
              autoComplete="name"
              className="field"
              placeholder="Ananya R."
            />
          </div>

          <div className="sm:col-span-1">
            <label htmlFor={`${id}-city`} className="field-label">
              City
            </label>
            <input
              id={`${id}-city`}
              name="city"
              required
              maxLength={60}
              autoComplete="address-level2"
              className="field"
              placeholder="Indore"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor={`${id}-contact`} className="field-label">
              Phone or email
            </label>
            <input
              id={`${id}-contact`}
              name="contact"
              required
              maxLength={120}
              inputMode="text"
              autoComplete="tel"
              className="field"
              placeholder="98765 43210 — or you@college.edu"
              aria-describedby={`${id}-contact-hint`}
            />
            <p id={`${id}-contact-hint`} className="mt-1.5 text-[0.78rem] text-ink-soft">
              Whichever you actually check. We message on WhatsApp, once per batch.
            </p>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor={`${id}-sku`} className="field-label">
              Which one are you after
            </label>
            <select id={`${id}-sku`} name="interestedSku" className="field" defaultValue="undecided">
              <option value="undecided">Still deciding</option>
              {options.map((option) => (
                <option key={option.slug} value={option.slug}>
                  {option.name}
                </option>
              ))}
            </select>
          </div>

          <fieldset className="sm:col-span-2">
            <legend className="field-label">Who&rsquo;s it for</legend>
            <div className="mt-1 flex flex-wrap gap-3">
              {[
                { value: "personal", label: "My own room" },
                { value: "gift", label: "A gift" },
              ].map((choice, index) => (
                <label
                  key={choice.value}
                  className="inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-line bg-bg-alt/60 px-4 py-2.5 text-[0.9rem] text-ink transition-colors has-[:checked]:border-accent-deep has-[:checked]:bg-accent-soft"
                >
                  <input
                    type="radio"
                    name="purpose"
                    value={choice.value}
                    defaultChecked={index === 0}
                    className="h-4 w-4 accent-[rgb(var(--c-accent-deep))]"
                  />
                  {choice.label}
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        {/* Honeypot: bots fill it, humans never see it. */}
        <div aria-hidden className="hidden">
          <label htmlFor={`${id}-company`}>Company</label>
          <input id={`${id}-company`} name="company" tabIndex={-1} autoComplete="off" />
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button type="submit" className="btn-primary" disabled={status === "submitting"}>
            {status === "submitting" ? "Adding you…" : "Join the waitlist"}
          </button>
          <p
            role="status"
            aria-live="polite"
            className={
              status === "error"
                ? "text-[0.85rem] text-[rgb(var(--c-accent-deep))]"
                : "text-[0.85rem] text-ink-soft"
            }
          >
            {message}
          </p>
        </div>

        <p className="mt-4 text-[0.78rem] leading-relaxed text-ink-soft">
          No newsletter. One message when a batch is ready, and nothing else.
        </p>
      </form>
    </div>
  );
}
