import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { fail } from "@/lib/api-helpers";
import { adminOk } from "@/lib/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* Borra la cuenta entera: licencias, pedidos y tickets caen en cascada. */
export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!(await adminOk(req))) return fail("admin key inválida", 401);
  const { id } = await context.params;
  const userId = Number(id);
  if (!userId) return fail("cuenta inválida");

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return fail("cuenta inexistente", 404);

  await prisma.license.deleteMany({ where: { userId } });
  await prisma.ticket.deleteMany({ where: { userId } });
  await prisma.order.deleteMany({ where: { userId } });
  await prisma.user.delete({ where: { id: userId } });

  return NextResponse.json({ ok: true, userId, email: user.email });
}
