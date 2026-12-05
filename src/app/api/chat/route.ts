import { Pinecone } from "@pinecone-database/pinecone";
import { NextResponse } from "next/server";

import { CHAT_CONFIG } from "@/lib/chat/config";

/**
 * POST /api/chat — the endpoint the storefront widget talks to.
 *
 * Proxies the conversation to Pinecone Assistant and streams the answer back as
 * Server-Sent Events. The proxy exists for three reasons the browser can't
 * handle itself: the Pinecone key must never reach the client, the storefront
 * is a different origin so CORS has to be answered explicitly, and a publicly
 * reachable endpoint that spends money needs a brake on it.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Per-IP rate limiting, in process memory.
 *
 * This is honest about what it is: good enough to stop a bored visitor holding
 * down enter, useless against anything distributed, and reset whenever the
 * serverless instance recycles. Before real traffic, move it to Vercel KV or
 * Upstash so the window is shared across instances.
 */
/**
 * Reads the Pinecone key, tolerating how it tends to arrive.
 *
 * A value copied out of a .env file and pasted into a hosting dashboard very
 * often brings its surrounding quotes along. Pinecone then rejects every
 * request with a generic auth error that gives no hint about the real cause,
 * so strip quotes and whitespace here rather than lose an afternoon to it.
 */
function pineconeApiKey(): string | undefined {
  const raw = process.env.PINECONE_API_KEY?.trim();
  if (!raw) return undefined;
  return raw.replace(/^["']|["']$/g, "").trim() || undefined;
}

const hits = new Map<string, { count: number; resetAt: number }>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = hits.get(ip);

  if (!entry || now > entry.resetAt) {
    hits.set(ip, { count: 1, resetAt: now + CHAT_CONFIG.rateLimit.windowMs });
    // Opportunistic sweep so the map can't grow without bound.
    if (hits.size > 5000) {
      for (const [key, value] of hits) if (now > value.resetAt) hits.delete(key);
    }
    return false;
  }

  entry.count += 1;
  return entry.count > CHAT_CONFIG.rateLimit.maxRequests;
}

/**
 * Which origins may call this endpoint.
 *
 * Three cases count as allowed:
 *   - an origin on the configured allowlist (the Shopify storefront);
 *   - the deployment's own origin, so the widget served from this very app
 *     isn't blocked by its own guard — a browser sends Origin on every POST,
 *     same-origin included, which is easy to forget;
 *   - any localhost port outside production, so dev servers don't need the
 *     allowlist edited each time the port changes.
 *
 * A request with no Origin header at all is not a browser (curl, a health
 * check, server-to-server) and is left to the rate limiter.
 */
function isAllowedOrigin(origin: string | null, request: Request): boolean {
  if (!origin) return true;
  if (CHAT_CONFIG.allowedOrigins.includes(origin)) return true;

  // Reconstruct this deployment's public origin; behind Vercel's proxy the
  // forwarded headers are the truthful ones.
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") ?? "https";
  if (host && origin === `${proto}://${host}`) return true;

  if (
    process.env.NODE_ENV !== "production" &&
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
  ) {
    return true;
  }

  return false;
}

function corsHeaders(origin: string | null, request: Request): Record<string, string> {
  const allowed = origin !== null && isAllowedOrigin(origin, request);
  return {
    // Echo the origin only when it is on the allowlist — never "*", since that
    // would let any site on the internet spend this key.
    ...(allowed ? { "Access-Control-Allow-Origin": origin } : {}),
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

export async function OPTIONS(request: Request) {
  return new Response(null, {
    status: 204,
    headers: corsHeaders(request.headers.get("origin"), request),
  });
}

interface IncomingMessage {
  role?: unknown;
  content?: unknown;
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const headers = corsHeaders(origin, request);

  // A cross-origin POST from a host we don't know gets nothing.
  if (!isAllowedOrigin(origin, request)) {
    return NextResponse.json({ error: "Origin not allowed." }, { status: 403, headers });
  }

  const apiKey = pineconeApiKey();
  if (!apiKey) {
    console.error("[chat] PINECONE_API_KEY is not set");
    return NextResponse.json(
      { error: "The assistant isn't configured yet." },
      { status: 503, headers },
    );
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";

  if (rateLimited(ip)) {
    return NextResponse.json(
      { error: "That's a lot of questions at once — give it a minute." },
      { status: 429, headers },
    );
  }

  let payload: { messages?: IncomingMessage[] };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Malformed request." }, { status: 400, headers });
  }

  // Normalise and bound whatever the browser sent. Never trust the client on
  // length — the prompt is billed by the token.
  const messages = (Array.isArray(payload.messages) ? payload.messages : [])
    .filter(
      (m): m is { role: string; content: string } =>
        typeof m?.content === "string" &&
        m.content.trim().length > 0 &&
        (m.role === "user" || m.role === "assistant"),
    )
    .slice(-CHAT_CONFIG.maxHistoryMessages)
    .map((m) => ({
      role: m.role,
      content: m.content.trim().slice(0, CHAT_CONFIG.maxMessageChars),
    }));

  if (messages.length === 0 || messages[messages.length - 1].role !== "user") {
    return NextResponse.json({ error: "Nothing to answer." }, { status: 400, headers });
  }

  try {
    const pc = new Pinecone({ apiKey });
    const assistant = pc.assistant(CHAT_CONFIG.assistantName);

    const stream = await assistant.chatStream({
      messages,
      model: CHAT_CONFIG.model,
      temperature: CHAT_CONFIG.temperature,
      includeHighlights: true,
    });

    const encoder = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (event: unknown) =>
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));

        try {
          // Citations are collected and sent once at the end rather than
          // interleaved, so the widget can render "Sources" under the answer.
          const citations: { name: string; url?: string }[] = [];

          for await (const chunk of stream) {
            if (chunk.type === "content_chunk") {
              const text = chunk.delta?.content;
              if (text) send({ type: "text", text });
            } else if (chunk.type === "citation") {
              for (const reference of chunk.citation?.references ?? []) {
                const name = reference.file?.name;
                if (name && !citations.some((c) => c.name === name)) {
                  citations.push({ name, url: reference.file?.signedUrl ?? undefined });
                }
              }
            } else if (chunk.type === "message_end") {
              if (citations.length > 0) send({ type: "citations", citations });
              send({ type: "done" });
            }
          }
        } catch (error) {
          console.error("[chat] stream failed:", error);
          send({
            type: "error",
            message: "Something went wrong answering that. Try again, or message us on WhatsApp.",
          });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(body, {
      headers: {
        ...headers,
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    console.error("[chat] request failed:", detail);

    // A short, non-sensitive classification: enough to tell a bad credential
    // from an upstream outage without putting anything secret in a public
    // response body.
    const code = /401|403|unauthorized|forbidden|invalid api key|authentication/i.test(detail)
      ? "upstream_auth"
      : /404|not found/i.test(detail)
        ? "upstream_not_found"
        : "upstream_error";

    return NextResponse.json(
      { error: "The assistant is unavailable right now.", code },
      { status: 502, headers },
    );
  }
}
