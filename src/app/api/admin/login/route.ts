import { NextResponse } from "next/server";

import { ADMIN_COOKIE, ADMIN_COOKIE_OPTIONS, checkPassword, issueSessionToken } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/admin/login — exchanges ADMIN_PASSWORD for a signed session cookie. */
export async function POST(request: Request) {
  if (!process.env.ADMIN_PASSWORD) {
    return NextResponse.json(
      { error: "ADMIN_PASSWORD is not set on this deployment. Add it to .env and restart." },
      { status: 503 },
    );
  }

  let password = "";
  try {
    const body = await request.json();
    password = typeof body?.password === "string" ? body.password : "";
  } catch {
    return NextResponse.json({ error: "Expected JSON." }, { status: 400 });
  }

  if (!checkPassword(password)) {
    // A deliberate small delay blunts trivial brute-forcing of a shared secret.
    await new Promise((resolve) => setTimeout(resolve, 600));
    return NextResponse.json({ error: "Wrong password." }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_COOKIE, issueSessionToken(), ADMIN_COOKIE_OPTIONS);
  return response;
}
