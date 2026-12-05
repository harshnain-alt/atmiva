import { prisma } from "@/lib/prisma";

/**
 * Live waitlist size. Returns 0 rather than throwing when the database is not
 * reachable yet, so the marketing pages still render during first-time setup.
 */
export async function getWaitlistCount(): Promise<number> {
  try {
    return await prisma.waitlistSignup.count();
  } catch {
    return 0;
  }
}
