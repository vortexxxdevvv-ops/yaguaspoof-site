import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { mintToken, verifyPassword } from "@/lib/auth";
import { fail, publicUser, readJson } from "@/lib/api-helpers";
import { clientIp, rateLimit, sweepRateLimits } from "@/lib/rate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = { email?: string; password?: string };

export async function POST(req: NextRequest) {
  const body = await readJson<Body>(req);
  const email = String(body?.email ?? "").trim().toLowerCase();

  sweepRateLimits();
  const limit = rateLimit(`login:${clientIp(req)}:${email}`, 8, 10 * 60 * 1000);
  if (!limit.ok) {
    return fail(`demasiados intentos, probá en ${limit.retryAfter}s`, 429, "rate_limited");
  }

  const password = String(body?.password ?? "");
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return fail("cuenta o contraseña incorrecta", 401);
  }
  return NextResponse.json({ token: mintToken(user.id, user.email), user: publicUser(user) });
}
