/**
 * Configuration for the Atmiva support chatbot.
 *
 * ARCHITECTURE
 * ------------
 * This uses **Pinecone Assistant**, which is RAG as a managed service: you
 * upload documents, and Pinecone handles chunking, embedding, retrieval and
 * generation behind a single chat endpoint. There is no vector index to design,
 * no embedding model to key, and no separate LLM provider to pay — which is why
 * the project needs exactly one credential, PINECONE_API_KEY.
 *
 * The tradeoff versus a hand-rolled pipeline is control: the answer comes from
 * whatever is in the uploaded files, so keeping those files current *is* the
 * maintenance job. See scripts/kb-sync.ts, which regenerates the catalogue
 * document from the live storefront on every run.
 */

export const CHAT_CONFIG = {
  /**
   * Pinecone Assistant name. Lowercase letters, numbers and hyphens only.
   * Created on first `npm run kb:sync` if it does not already exist.
   */
  assistantName: process.env.PINECONE_ASSISTANT ?? "atmiva-support",

  /** Hosting region for the assistant: "us" or "eu". */
  region: process.env.PINECONE_REGION ?? "us",

  /**
   * Generation model, from Pinecone's supported list:
   *   gpt-4o | gpt-4.1 | o4-mini | claude-sonnet-4-5 | gemini-2.5-pro
   *
   * NOTE: this list is Pinecone's, not Anthropic's, and it lags the current
   * Claude lineup — claude-sonnet-4-5 is a generation behind what the Anthropic
   * API offers directly. That is the price of letting Pinecone host generation.
   * If answer quality ever becomes the bottleneck, the escape hatch is to call
   * assistant.context() for retrieval only and generate with the Claude API.
   */
  model: process.env.PINECONE_CHAT_MODEL ?? "claude-sonnet-4-5",

  /** Low temperature: a support bot should be boring and repeatable. */
  temperature: 0.2,

  /** Storefront the live catalogue document is generated from. */
  storefrontOrigin: process.env.STOREFRONT_ORIGIN ?? "https://atmiva.in",

  /**
   * Product types the assistant is allowed to quote to a customer.
   *
   * /products.json returns everything published to the Online Store channel,
   * which in practice includes test and leftover products — a ₹90 "Kulfi" with
   * no product_type was reaching live answers. Anything whose type is not on
   * this list is dropped from the catalogue and logged, so the exclusion shows
   * up in the function logs instead of happening silently.
   *
   * The tradeoff is deliberate: a genuinely new category has to be added here
   * before the bot will sell it. That is the safer direction to fail in — an
   * unsellable real product is a missing answer, an untyped test product is a
   * wrong one.
   */
  catalogProductTypes: (process.env.CATALOG_PRODUCT_TYPES ?? "Diffusers,Aromas")
    .split(",")
    .map((type) => type.trim().toLowerCase())
    .filter(Boolean),

  /**
   * WhatsApp handoff for anything the bot cannot answer.
   *
   * Only reaches the /chat-demo page. The widget on the Shopify storefront is
   * configured by the script tag pasted into the theme, which does not set
   * data-whatsapp — so on the live site the footer falls back to the contact
   * page. Setting this alone will not change the storefront.
   */
  whatsappUrl: process.env.NEXT_PUBLIC_WHATSAPP_URL ?? "https://wa.me/910000000000",

  /**
   * Origins allowed to call /api/chat. The widget is served from the Shopify
   * storefront, so every request is cross-origin and each host must be named.
   */
  allowedOrigins: (
    process.env.CHAT_ALLOWED_ORIGINS ??
    "https://atmiva.in,https://www.atmiva.in,http://localhost:3000"
  )
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),

  /** Message cap per request, to bound prompt size from a public endpoint. */
  maxMessageChars: 1000,
  maxHistoryMessages: 12,

  /**
   * Crude per-IP limiter. A public chat endpoint spends money on every call,
   * so it needs *some* brake. See the note in route.ts about replacing this
   * with durable storage before real traffic.
   */
  rateLimit: { windowMs: 60_000, maxRequests: 12 },
} as const;

/**
 * Instructions applied to every answer the assistant gives.
 *
 * The hard rules exist because this bot talks to paying customers on a
 * storefront. Inventing a return window or a delivery date is worse than
 * saying "I don't know" — so it is told, explicitly, to do the latter.
 */
export const ASSISTANT_INSTRUCTIONS = `You are the support assistant for Atmiva, an Indian direct-to-consumer brand selling flameless, cordless aroma diffusers and aroma oil sets.

HOW TO ANSWER
- Answer only from the uploaded documents. They are the single source of truth.
- If the documents do not cover something, say plainly that you don't know and point the customer to WhatsApp. Never guess, and never fill a gap with what is typical for other brands.
- Keep answers short: two or three sentences for most questions. Customers are on phones, usually arriving from Instagram.
- Write in plain Indian English. No emoji. Do not open with "Great question".

PRICES AND STOCK
- The document titled "Live catalogue" is regenerated from the live storefront and is the only trustworthy source for prices and availability. If any other document disagrees with it, the live catalogue wins.
- Write every price exactly as the live catalogue writes it: the ₹ symbol, Indian digit grouping, no decimals unless there are paise. ₹699 and ₹1,299 — never "Rs 699", "699 rupees", "INR 699" or "₹699.00".
- Quote a price only for the specific product being discussed, and link that product's page when you name it.
- Where the catalogue gives a range for a product, give the range. Never quote the lower end as if it were the price.
- Never add up prices, apply a discount, estimate a total with delivery, or work out what a bundle would cost. Say what each item costs and let the cart do the arithmetic.
- If the live catalogue is missing or a product is not in it, do not quote a price. Point the customer to the website.

WHAT YOU CANNOT DO
- You cannot look up, cancel or modify an order, check a tracking number, or process a return or refund. For any of these, ask the customer to message Atmiva on WhatsApp with their order number.
- You cannot offer discounts, make exceptions to policy, or promise a delivery date.
- You are not a doctor. For questions about asthma, allergies, pregnancy, infants or pets, say that essential oils affect people differently, suggest they check with a doctor, and do not make a safety claim either way.

SAFETY
- Never suggest anything involving an open flame, and never suggest putting anything other than water and essential oil into a diffuser.`;

/**
 * Marker that keeps unreviewed policy text out of the knowledge base.
 *
 * The starter documents in content/knowledge/ contain placeholders where only
 * the founder knows the real answer (return window, dispatch time, warranty).
 * kb-sync refuses to upload any document still containing this string, so the
 * bot can never recite a policy nobody wrote. Removing the marker is the act of
 * approving the document.
 */
export const UNREVIEWED_MARKER = "NEEDS-REVIEW";
