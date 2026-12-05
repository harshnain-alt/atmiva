import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SignupSchema = z.object({
  name: z.string().trim().min(1, "Tell us your name.").max(80),
  contact: z
    .string()
    .trim()
    .min(6, "Add a phone number or an email we can reach you on.")
    .max(120),
  city: z.string().trim().min(1, "Which city?").max(60),
  interestedSku: z.string().trim().max(60).default("undecided"),
  purpose: z.enum(["personal", "gift"]).default("personal"),
  source: z.string().trim().max(40).optional(),
  /**
   * Honeypot — see the hidden field in WaitlistForm. Deliberately NOT
   * constrained: validating it would reject bots with a schema error that
   * names the field. It is checked after parsing instead, and a filled value
   * gets a normal-looking 200.
   */
  company: z.string().optional(),
});

/** GET /api/waitlist — live signup count, used by the home page counter. */
export async function GET() {
  try {
    const count = await prisma.waitlistSignup.count();
    return NextResponse.json({ count }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[waitlist] count failed", error);
    return NextResponse.json({ count: 0 }, { status: 200 });
  }
}

/** POST /api/waitlist — records a signup and returns the new count. */
export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Expected JSON." }, { status: 400 });
  }

  const parsed = SignupSchema.safeParse(payload);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return NextResponse.json({ error: first?.message ?? "Check the form and try again." }, { status: 400 });
  }

  // A filled honeypot is a bot. Respond exactly like a success so it learns
  // nothing, but write nothing to the database.
  if (parsed.data.company && parsed.data.company.trim() !== "") {
    const count = await prisma.waitlistSignup.count().catch(() => 0);
    return NextResponse.json({ ok: true, count, alreadyOnList: false });
  }

  const { name, contact, city, interestedSku, purpose } = parsed.data;

  try {
    // Light de-duplication: the same contact joining twice updates rather than
    // stacking rows, so the public counter stays honest.
    const existing = await prisma.waitlistSignup.findFirst({ where: { contact } });

    if (existing) {
      await prisma.waitlistSignup.update({
        where: { id: existing.id },
        data: { name, city, interestedSku, purpose },
      });
    } else {
      await prisma.waitlistSignup.create({
        data: {
          name,
          contact,
          city,
          interestedSku,
          purpose,
          source: parsed.data.source ?? "direct",
        },
      });
    }

    const count = await prisma.waitlistSignup.count();
    return NextResponse.json({ ok: true, count, alreadyOnList: Boolean(existing) });
  } catch (error) {
    console.error("[waitlist] create failed", error);
    return NextResponse.json(
      { error: "We couldn't save that. Try again, or message us on WhatsApp." },
      { status: 500 },
    );
  }
}
