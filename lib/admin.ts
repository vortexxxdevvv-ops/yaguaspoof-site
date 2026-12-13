import type { NextRequest } from "next/server";
import { prisma } from "./db";
import { sessionFromRequest } from "./auth";

/*
 * Dos formas de entrar al panel: la llave de admin (x-admin-key / ?key=) o una
 * cuenta con role "admin" (elbatysa). La llave sirve para curl y emergencias.
 */
export function adminKeyOk(req: NextRequest) {
  const key = process.env.ADMIN_KEY ?? "";
  const supplied = req.headers.get("x-admin-key") ?? req.nextUrl.searchParams.get("key") ?? "";
  return key.length > 0 && supplied === key;
}

export async function adminOk(req: NextRequest) {
  if (adminKeyOk(req)) return true;
  const session = sessionFromRequest(req);
  if (!session) return false;
  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    select: { role: true },
  });
  return user?.role === "admin";
}

export function adminEmails() {
  return (process.env.ADMIN_EMAILS ?? "elbatysa@gmail.com")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}
