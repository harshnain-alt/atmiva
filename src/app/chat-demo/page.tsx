import type { Metadata } from "next";
import Script from "next/script";

import { CHAT_CONFIG } from "@/lib/chat/config";

/**
 * Local harness for the storefront chat widget.
 *
 * This page exists so the widget can be seen and exercised without touching the
 * live Shopify theme. It loads exactly the same /atmiva-chat.js that the theme
 * will load, with the same data attributes, so what you see here is what the
 * storefront gets.
 *
 * It is excluded from the sitemap and marked noindex — it is a workbench, not a
 * page for customers.
 */
export const metadata: Metadata = {
  title: "Chat widget preview",
  robots: { index: false, follow: false },
};

const SNIPPET = `<script
  src="https://YOUR-VERCEL-APP.vercel.app/atmiva-chat.js"
  data-api="https://YOUR-VERCEL-APP.vercel.app/api/chat"
  data-whatsapp="${CHAT_CONFIG.whatsappUrl}"
  defer
></script>`;

export default function ChatDemoPage() {
  return (
    <>
      <section className="container-x py-14 lg:py-20">
        <p className="eyebrow">Internal</p>
        <h1 className="mt-3 max-w-2xl text-display-md text-ink text-balance">
          Chat widget preview
        </h1>
        <p className="mt-4 max-w-xl text-[1rem] leading-relaxed text-ink-soft text-pretty">
          The monkey in the bottom-right corner is the launcher the storefront
          will show. He hops, waves and asks to chat; clicking him opens the
          assistant. This is the real widget, loaded the same way Shopify will
          load it.
        </p>

        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          <div className="card p-6">
            <h2 className="font-display text-xl font-semibold text-ink">Before it can answer</h2>
            <ol className="mt-4 space-y-3 text-[0.95rem] leading-relaxed text-ink-soft">
              <li>
                <span className="numeric text-accent-deep">01</span> Put a Pinecone key in{" "}
                <code className="numeric text-ink">.env</code> as{" "}
                <code className="numeric text-ink">PINECONE_API_KEY</code>.
              </li>
              <li>
                <span className="numeric text-accent-deep">02</span> Run{" "}
                <code className="numeric text-ink">npm run kb:sync</code> to create the assistant
                and upload the knowledge base.
              </li>
              <li>
                <span className="numeric text-accent-deep">03</span> Reload this page and ask him
                something.
              </li>
            </ol>
            <p className="mt-5 text-[0.85rem] leading-relaxed text-ink-soft">
              Until then the widget still opens and animates — it just reports that the assistant
              isn&rsquo;t configured, rather than failing silently.
            </p>
          </div>

          <div className="card p-6">
            <h2 className="font-display text-xl font-semibold text-ink">Shopify install</h2>
            <p className="mt-3 text-[0.9rem] leading-relaxed text-ink-soft">
              Online Store → Themes → ⋯ → Edit code → <code className="numeric text-ink">layout/theme.liquid</code>,
              immediately above <code className="numeric text-ink">&lt;/body&gt;</code>:
            </p>
            <pre className="mt-4 overflow-x-auto rounded-lg border border-line bg-bg-alt p-4 text-[0.75rem] leading-relaxed text-ink">
              <code className="numeric">{SNIPPET}</code>
            </pre>
            <p className="mt-4 text-[0.85rem] leading-relaxed text-ink-soft">
              Replace both URLs with the deployed Vercel domain, and make sure that domain plus{" "}
              <code className="numeric text-ink">https://atmiva.in</code> are listed in{" "}
              <code className="numeric text-ink">CHAT_ALLOWED_ORIGINS</code>.
            </p>
          </div>
        </div>
      </section>

      {/* The same script tag the Shopify theme will carry. */}
      <Script
        src="/atmiva-chat.js"
        strategy="afterInteractive"
        data-api="/api/chat"
        data-whatsapp={CHAT_CONFIG.whatsappUrl}
        /* On the real storefront the page host IS the shop, so product links
           resolve on their own. Here the page is localhost, so the shop has to
           be named or those links render as inert text. */
        data-shop={CHAT_CONFIG.storefrontOrigin}
      />
    </>
  );
}
