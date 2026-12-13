import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword, mintToken } from "@/lib/auth";
import { fail, publicUser, readJson } from "@/lib/api-helpers";
import { adminEmails } from "@/lib/admin";
import { clientIp, rateLimit, sweepRateLimits } from "@/lib/rate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = { email?: string; password?: string };

export async function POST(req: NextRequest) {
  /* El panel del exe no crea cuentas: la cuenta se crea en la web. Esto cubre
     también a los binarios viejos, que todavía muestran el formulario. */
  const origin = req.headers.get("origin") ?? "";
  if (origin === "https://app.yaguaspoof.local") {
    return fail("la cuenta se crea en yagua.store, no desde el spoofer", 403, "register_web_only");
  }

  sweepRateLimits();
  const limit = rateLimit(`register:${clientIp(req)}`, 6, 10 * 60 * 1000);
  if (!limit.ok) {
    return fail(`demasiados intentos, probá en ${limit.retryAfter}s`, 429, "rate_limited");
  }

  const body = await readJson<Body>(req);
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail("correo inválido");
  if (password.length < 8) return fail("la contraseña necesita 8 caracteres o más");

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return fail("esa cuenta ya existe", 409);

  const role = adminEmails().includes(email) ? "admin" : "user";

  try {
    const user = await prisma.user.create({
      data: { email, passwordHash: await hashPassword(password), role },
    });
    return NextResponse.json({ token: mintToken(user.id, user.email), user: publicUser(user) });
  } catch {
    return fail("no se pudo crear la cuenta", 500);
  }
}
