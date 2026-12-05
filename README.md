# Atmiva

Storefront for **Atmiva** — cordless, flameless water-mist aroma diffusers for hostels, PGs and
first rented flats in India.

Next.js 14 (App Router) · TypeScript · Tailwind CSS · Prisma · SQLite locally / Postgres in
production · Razorpay as the payment provider.

> **Payments are in sandbox mode out of the box.** Without live Razorpay keys the checkout records
> orders in the database and clearly labels them as test orders. Nothing is charged, and no
> payment is created or captured. See [Razorpay](#razorpay-payments) below.

---

## Quick start

```bash
npm install
cp .env.example .env      # Windows: copy .env.example .env
npm run db:push           # create the SQLite schema from prisma/schema.prisma
npm run db:seed           # load the 4 diffusers + the oil kit
npm run dev               # http://localhost:3000
```

That's it — SQLite means there is no database server to install for local development.

A throwaway `.env` for local development is already present (SQLite path, admin password
`atmiva-dev`), so you can skip the copy step if you just want to look around. Replace every
value in it before deploying anywhere.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server on port 3000 |
| `npm run build` | `prisma generate` + production build |
| `npm start` | Serve the production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint via `next lint` (config in `.eslintrc.json`) |
| `npm run check:contrast` | WCAG contrast audit of the palette; exits non-zero on a failure |
| `npm run db:push` | Push `schema.prisma` to the database (no migration files) |
| `npm run db:migrate` | Create and apply a named migration |
| `npm run db:seed` | Seed/refresh the product catalogue (idempotent) |
| `npm run db:studio` | Prisma Studio, a GUI over the data |

---

## Environment variables

Copy `.env.example` to `.env` and fill in what you need. Only `DATABASE_URL` is required to run
locally.

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | `file:./dev.db` locally; a Postgres connection string in production |
| `RAZORPAY_KEY_ID` | for live payments | Razorpay API key id (server side) |
| `RAZORPAY_KEY_SECRET` | for live payments | Razorpay API key secret — **never** expose to the browser |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | for live payments | Same key id, needed in the browser to open the checkout modal |
| `RAZORPAY_WEBHOOK_SECRET` | optional | Verifies incoming Razorpay webhooks |
| `ADMIN_PASSWORD` | for `/admin` | Shared password for the founder dashboard |
| `ADMIN_SESSION_SECRET` | for `/admin` | Random string used to sign the admin session cookie |
| `NEXT_PUBLIC_SITE_URL` | recommended | Canonical URL used for metadata, sitemap and Open Graph |

Generate a session secret with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## Database

### Local: SQLite

`prisma/schema.prisma` ships with `provider = "sqlite"` so the project runs with zero setup.

### Production: Postgres

1. Change the datasource in `prisma/schema.prisma`:

   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```

2. Point `DATABASE_URL` at Vercel Postgres, Neon or Supabase.
3. `npx prisma migrate dev --name init` locally, then `npx prisma migrate deploy` on the server.

No model changes are needed. Image and highlight lists are stored as JSON strings rather than
`String[]` precisely so the same schema works on both engines.

### Models

- **Product** — `slug`, `name`, `kind` (`diffuser` | `accessory`), `sizeMl`, `priceInr`, `tagline`,
  `description`, `images` (JSON), `highlights` (JSON), `sortOrder`, `active`
- **Order** — customer name / phone / email, structured address, `status`, `testMode`,
  `subtotalInr` / `shippingInr` / `totalInr`, Razorpay ids, a short human `reference` (`ATM-7F3K2Q`)
- **OrderItem** — `orderId`, `productId`, `productName` (denormalised), `quantity`, `unitPriceInr`
- **WaitlistSignup** — `name`, `contact`, `city`, `interestedSku`, `purpose` (`personal` | `gift`),
  `source`

Order statuses: `SANDBOX_PENDING` → `PENDING` → `PAID` → `FULFILLED`, plus `CANCELLED` and
`FAILED`.

### Seeding

`prisma/seed.ts` reads the catalogue from [`src/lib/catalog.ts`](src/lib/catalog.ts) — the single
source of truth for product copy — and upserts by slug, so re-running after a copy change updates
rows instead of duplicating them.

It seeds **products only**. No sample orders, signups or reviews are ever generated: the dashboard
should show real data from day one.

If the database is unreachable or empty, the storefront falls back to the same in-code catalogue so
pages still render during setup. A warning is logged when that happens.

---

## Razorpay payments

The integration point lives in [`src/lib/razorpay.ts`](src/lib/razorpay.ts) and talks to the
Razorpay REST API with `fetch` + HTTP Basic auth — there is no SDK to install.

**Current behaviour with no keys (default):**

- `POST /api/orders` validates the form, re-resolves every line item's price server-side, writes the
  order with `status = "SANDBOX_PENDING"` and `testMode = true`, and returns no Razorpay order id.
- The checkout page shows a sandbox banner, the button reads "Place test order", and the
  confirmation page repeats that nothing was charged.

**To go live:**

1. Create a Razorpay account and complete KYC.
2. Dashboard → Settings → API Keys → **Generate Test Key**.
3. Put the values in `.env`:
   ```bash
   RAZORPAY_KEY_ID="rzp_test_xxxxxxxx"
   RAZORPAY_KEY_SECRET="xxxxxxxxxxxxxxxx"
   NEXT_PUBLIC_RAZORPAY_KEY_ID="rzp_test_xxxxxxxx"
   ```
4. Restart. `POST /api/orders` now creates a real Razorpay order, the client loads
   `checkout.razorpay.com/v1/checkout.js` and opens the modal, and the handler posts to
   `POST /api/razorpay/verify`.
5. `/api/razorpay/verify` recomputes `HMAC_SHA256(order_id|payment_id, key_secret)` and only marks
   the order `PAID` when the signature matches. A mismatch marks it `FAILED`.
6. Test with Razorpay's test cards, then swap in a live key and flip the account to Live mode.

7. Optional but recommended — add the webhook so a customer who closes the tab mid-payment still
   gets their order marked paid. Dashboard → Settings → Webhooks → Add New Webhook:
   - URL: `https://<your-domain>/api/razorpay/webhook`
   - Events: `payment.captured`, `payment.failed`
   - Secret: the same value you put in `RAZORPAY_WEBHOOK_SECRET`

   The route verifies the HMAC over the raw request bytes before touching the database, refuses
   every request while the secret is unset, and will not downgrade an order a human has already
   moved to `FULFILLED` or `CANCELLED`.

Search the repo for `TODO` to find every spot that needs real credentials.

---

## Admin dashboard

`/admin` is gated by a single shared password (`ADMIN_PASSWORD`), exchanged for a signed, httpOnly,
12-hour session cookie. No user table, no roles — deliberately the smallest thing a solo founder can
use on day one.

It gives you:

- **Waitlist** — every signup, sortable by any column, with an "Export waitlist CSV" button
- **Orders** — status, line items, customer phone/email, full shipping address and order notes,
  with an inline status dropdown and a CSV export
- Four summary tiles: signups, orders, paid revenue, and the share of signups buying as a gift

Exports go through `GET /api/admin/export?type=waitlist|orders`, which re-checks the session cookie
and escapes CSV cells (including a guard against spreadsheet formula injection).

If you outgrow it, swap `src/lib/admin-auth.ts` for a real auth provider — nothing else depends on
it beyond `isAdminRequestAuthenticated()`.

---

## Product photography

There is no product photography yet, so **every image slot renders a labelled placeholder** —
hand-drawn SVG silhouettes of each product at the exact aspect ratio the final photo will occupy,
not grey boxes or broken image icons.

To drop in real photos:

1. Put the files in `public/products/`, e.g. `public/products/volcano-diffuser-01.jpg`.
2. Add the paths to that product's `images` array in `src/lib/catalog.ts`.
3. Re-run `npm run db:seed`.

`<ProductMedia />` in [`src/components/product-visual.tsx`](src/components/product-visual.tsx)
already prefers a real image whenever one exists, so nothing else changes.

**Shot list** (the PDP gallery slots double as the brief):

| Slot | Ratio | Shot |
| --- | --- | --- |
| `images[0]` | 4:5 | Packshot — product against a plain cream sweep |
| `images[1]` | 4:5 | Detail — ember core, wood grain or base material, close up |
| `images[2]` | 4:5 | In room — on a hostel desk or nightstand, mist visible |
| card / thumb | 1:1 | Derived from `images[0]` |
| home hero | 16:9 or 4:5 | Lifestyle, mist against a dark wall |

When you start serving images from a CDN, register the hostname in `next.config.mjs` and switch
the `<img>` in `ProductMedia` to `next/image`.

---

## Design system

Tokens live as CSS custom properties in [`src/app/globals.css`](src/app/globals.css) and are mapped
into Tailwind in `tailwind.config.ts` as RGB channels, so `bg-accent/10` style opacity modifiers
work and a single `data-theme` swap re-themes everything.

**Light** — bg `#F6F1E4`, bg-alt `#EEE4CC`, surface `#FFFDF8`, ink `#26201B`, ink-soft `#6E6355`,
accent `#A9822E`, accent-deep `#7A5C1E`, accent-soft `#DCC48B`, line `#DFD2B0`

**Dark** — bg `#1E1712`, bg-alt `#241C15`, surface `#29211A`, ink `#F2E9D8`, ink-soft `#B7A98C`,
accent `#E3BE6E`, accent-deep `#F0CE7E`, accent-soft `#4B3B24`, line `#3B3021`

Type: **Fraunces** for display (variable, with `SOFT`/`WONK` axes and italics), **Work Sans** for
body, **IBM Plex Mono** with `tabular-nums` for prices, capacities and data labels.

Motifs: `.mist-rings` (stacked radial gradients) behind hero imagery and key numbers; `.hang-tag`
product cards with a punched hole and a rotated `.price-sticker`.

### Theming

Three states: light, dark, and system. `:root` carries the light palette; the dark palette is
redefined under both `@media (prefers-color-scheme: dark)` (guarded by
`:root:not([data-theme="light"])`) and `:root[data-theme="dark"]`, so an explicit choice always wins
and the system setting is still reachable. The toggle cycles system → dark → light → system, and an
inline script in the root layout applies a stored choice before first paint.

---

## Accessibility & responsiveness

- Mobile-first; laid out and checked down to 360px
- Semantic landmarks, a skip link, and `aria-current` / `aria-sort` / `aria-live` where they matter
- Every form control has a real `<label>`; errors are announced via `role="alert"`
- Visible 2px focus ring on every interactive element in both themes
- Contrast is **measured, not assumed**: `npm run check:contrast` parses the tokens straight out of
  `globals.css` and checks 15 foreground/background pairs per theme against WCAG 2.1 AA — 4.5:1 for
  text, 3:1 for control boundaries and focus rings. All 30 pass. Run it after any palette change;
  it exits non-zero on a failure, so it drops straight into CI.
- Four tokens exist purely to keep that true, because the base palette alone did not:
  `--c-on-accent` (label on a filled accent button), `--c-on-accent-soft` (price sticker and chips —
  `accent-deep` on the tan chip is only 3.65:1 in light mode), `--c-accent-hover` (light darkens on
  hover, dark lightens; going lighter in light mode dropped the label to 3.49:1), and
  `--c-line-strong` (form control borders — `--c-line` is a ~1.4:1 hairline, fine for decorative
  separators but below the 3:1 minimum where the border *is* the control's only boundary)
- All animation is disabled under `prefers-reduced-motion`

---

## Rendering and caching

Most traffic arrives in bursts — one Instagram story, a few thousand phones in an hour — so the
pages that everyone lands on are cached and the pages that touch a specific person's data are not.

| Route | Mode | Why |
| --- | --- | --- |
| `/` | ISR, 300s | Cached for time-to-first-byte. The waitlist counter is still live: `WaitlistForm` re-fetches the real count from `/api/waitlist` (`no-store`) on mount, so a cached page still shows the true number. |
| `/products` | ISR, 300s | Catalogue changes a few times a year. |
| `/products/[slug]` | SSG + ISR, 300s | All five SKUs are prerendered at build. An unknown slug still renders on demand and 404s if it isn't in the catalogue. |
| `/sitemap.xml` | ISR, 3600s | |
| `/cart` | Static | Cart state is client-side only. |
| `/checkout`, `/checkout/confirmation/[reference]`, `/admin` | Dynamic | Per-request, per-person data. Never cached. |
| `/api/*` | Dynamic | |

After editing `src/lib/catalog.ts` and re-seeding, a redeploy (or waiting out the 300s window)
publishes the change. If you later want instant invalidation, wrap `getProducts()` in
`unstable_cache` with a tag and call `revalidateTag` from the seed script.

---

## Deploying to Vercel

1. Push the repo to GitHub and import it in Vercel.
2. Switch the Prisma provider to `postgresql` (see [Database](#database)) and create a Postgres
   database.
3. Add every variable from `.env.example` to the Vercel project (Production and Preview).
4. Build command: `npm run build` (it runs `prisma generate` first). Install command: default.
5. Run migrations once against the production database:
   ```bash
   npx prisma migrate deploy
   npx prisma db seed
   ```
6. Set `NEXT_PUBLIC_SITE_URL` to the real domain so canonical URLs, `sitemap.xml`, `robots.txt` and
   Open Graph tags point at the right place.

---

## Routes

| Route | What it is |
| --- | --- |
| `/` | Hero, problem framing, comparison, featured products, how it works, brand story, waitlist |
| `/products` | Grid of all five SKUs, filterable by size and price, sortable by price |
| `/products/[slug]` | Gallery, price, specs, oil-kit cross-sell, comparison block, related products |
| `/cart` | Line items, quantity steppers, subtotal, promo code stub, checkout CTA |
| `/checkout` | Shipping address form, order summary, Razorpay integration point |
| `/checkout/confirmation/[reference]` | Order confirmation, read back from the database |
| `/admin` | Password-gated founder dashboard |
| `/sitemap.xml`, `/robots.txt` | Generated from `src/app/sitemap.ts` and `src/app/robots.ts` |
| `/opengraph-image` | Generated 1200×630 link preview card for the home page |
| `/products/[slug]/opengraph-image` | Per-product preview card with real name, size and price |

### API

| Endpoint | Purpose |
| --- | --- |
| `GET /api/waitlist` | Live signup count for the home page counter |
| `POST /api/waitlist` | Records a signup (validated, de-duplicated by contact, honeypot-protected) |
| `POST /api/orders` | Validates, re-prices server-side, persists the order, optionally creates a Razorpay order |
| `POST /api/razorpay/verify` | HMAC signature verification; marks the order `PAID` or `FAILED` |
| `POST /api/razorpay/webhook` | Server-to-server backstop for captures the browser handler missed |
| `POST /api/admin/login` / `logout` | Admin session cookie |
| `GET /api/admin/export` | Waitlist or orders CSV |

---

## Notes on data integrity

A few things are deliberate:

- **No invented social proof.** There are no customer reviews, ratings, testimonials or order
  counts anywhere in the codebase. The one quote on the home page is attributed to the brand itself,
  clearly labelled as a founding note. The waitlist counter reads the real row count, which is `0`
  until someone signs up.
- **No fake payment confirmations.** Sandbox orders are labelled as test orders on the checkout
  page, on the confirmation page and in the admin table. The verify route refuses to run at all
  without a key secret rather than optimistically marking anything paid.
- **Prices are never trusted from the client.** The cart sends only slug and quantity; unit prices
  and the total are recomputed server-side in `POST /api/orders`.

---

## Storefront chatbot

A support chatbot for atmiva.in, built on **Pinecone Assistant**. Pinecone does
the chunking, embedding, retrieval *and* generation, so the whole thing needs
exactly one credential: `PINECONE_API_KEY`. There is no separate LLM key.

### Setup

```bash
npm install
# put PINECONE_API_KEY in .env (https://app.pinecone.io -> API Keys)
npm run kb:sync     # creates the assistant and uploads the knowledge base
npm run dev         # then open http://localhost:3000/chat-demo
```

`kb:sync` is idempotent — run it after every knowledge edit and whenever prices
change. It replaces documents in place rather than duplicating them, and deletes
documents you removed from the repo.

### Where the answers come from

| Source | Built by | Refreshed |
|---|---|---|
| `live-catalogue.md` | Generated from `atmiva.in/products.json` | Every `kb:sync` |
| `product-*.md` | The storefront's own product descriptions | Every `kb:sync` |
| `content/knowledge/*.md` | You | When you edit them |

Prices live **only** in the generated catalogue document, never in hand-written
text. A price embedded into prose goes stale the moment it changes and the bot
then repeats it confidently forever; keeping it in one regenerated document
means one `kb:sync` fixes every answer.

### The review gate

Any file in `content/knowledge/` containing the string `NEEDS-REVIEW` is skipped
by `kb:sync`, and the script says which ones it skipped.

`shipping-and-delivery.md` and `returns-and-warranty.md` ship this way, full of
`PLACEHOLDER` values, because only you know the real dispatch time, return window
and warranty terms. Until you fill them in, the bot answers those questions with
"I don't know, message us on WhatsApp" — which is correct. Replace the
placeholders, delete the marker line, re-run `kb:sync`.

### Installing the widget on Shopify

Online Store -> Themes -> ... -> Edit code -> `layout/theme.liquid`, immediately
above the closing `</body>` tag:

```html
<script
  src="https://YOUR-VERCEL-APP.vercel.app/atmiva-chat.js"
  data-api="https://YOUR-VERCEL-APP.vercel.app/api/chat"
  data-whatsapp="https://wa.me/91XXXXXXXXXX"
  defer
></script>
```

Then add that Vercel domain to `CHAT_ALLOWED_ORIGINS` alongside
`https://atmiva.in`. The endpoint refuses browser requests from any origin not
on that list (its own origin and localhost are always allowed).

The launcher is an animated monkey — hand-drawn SVG, no image files — who hops,
waves, blinks and asks to chat. He renders into a shadow root, so the Shopify
theme cannot restyle him and he cannot leak styles into the store. All animation
stops under `prefers-reduced-motion`.

### Things worth knowing

- **Model**: set by `PINECONE_CHAT_MODEL`. Pinecone's list is `gpt-4o`,
  `gpt-4.1`, `o4-mini`, `claude-sonnet-4-5`, `gemini-2.5-pro`. This is Pinecone's
  lineup, not Anthropic's, and it lags the current Claude models. If answer
  quality ever becomes the bottleneck, the escape hatch is `assistant.context()`
  for retrieval only, generating with the Claude API directly.
- **Rate limiting** in `src/app/api/chat/route.ts` is in-process memory: fine
  against someone holding down enter, useless against anything distributed, and
  reset whenever the serverless instance recycles. Move it to Vercel KV or
  Upstash before real traffic.
- **`next.config.mjs`** marks the Pinecone SDK as a server external package.
  Without it, webpack rewrites the SDK's `node:stream` use and `chatStream()`
  fails with "Cannot read properties of undefined (reading 'fromWeb')".
- **Node 22+** is required by the Pinecone SDK (declared in `engines`).
- The bot is told it cannot look up orders, offer discounts, promise delivery
  dates, or give medical advice about oils. Those all route to WhatsApp.
