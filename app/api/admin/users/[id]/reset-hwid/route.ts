import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { fail } from "@/lib/api-helpers";
import { adminOk } from "@/lib/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/*
 * Soporte: el cliente cambió de equipo y hay que liberar el asiento. Borra el
 * HWID de sus licencias y de la cuenta; la próxima activación lo vuelve a atar.
 */
export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!(await adminOk(req))) return fail("admin key inválida", 401);
  const { id } = await context.params;
  const userId = Number(id);
  if (!userId) return fail("cuenta inválida");

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return fail("cuenta inexistente", 404);

  const licenses = await prisma.license.updateMany({ where: { userId }, data: { hwid: null } });
  await prisma.user.update({ where: { id: userId }, data: { lastHwid: null } });

  return NextResponse.json({ ok: true, userId, released: licenses.count });
}
