"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function AdminLogin({ configured }: { configured: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");

    const password = new FormData(event.currentTarget).get("password");

    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    }).catch(() => null);

    if (!response || !response.ok) {
      const data = await response?.json().catch(() => ({}));
      setError(data?.error ?? "Couldn't sign in.");
      setBusy(false);
      return;
    }

    router.refresh();
  }

  return (
    <div className="mx-auto max-w-sm py-16">
      <div className="relative isolate">
        <div aria-hidden className="mist-rings absolute -inset-10 -z-10" />
        <p className="eyebrow">Atmiva</p>
        <h1 className="mt-2 font-display text-[2rem] font-semibold text-ink">Founder dashboard</h1>
      </div>

      {!configured ? (
        <div className="mt-7 rounded-xl border border-accent-deep/45 bg-accent-soft/50 p-4 text-[0.9rem] leading-relaxed text-ink">
          <p className="numeric text-[0.7rem] uppercase tracking-[0.16em] text-[rgb(var(--c-on-accent-soft))]">
            Not configured
          </p>
          <p className="mt-2">
            Set <code className="numeric">ADMIN_PASSWORD</code> in your environment and restart the
            server to enable this page.
          </p>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="card mt-7 p-5">
          <label htmlFor="password" className="field-label">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            autoFocus
            className="field"
          />
          <button type="submit" className="btn-primary mt-4 w-full" disabled={busy}>
            {busy ? "Checking…" : "Sign in"}
          </button>
          <p role="alert" aria-live="assertive" className="mt-3 min-h-[1.1rem] text-[0.82rem] text-[rgb(var(--c-accent-deep))]">
            {error}
          </p>
        </form>
      )}
    </div>
  );
}
