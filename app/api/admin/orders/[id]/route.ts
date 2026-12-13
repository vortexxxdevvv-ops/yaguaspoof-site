import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { fail } from "@/lib/api-helpers";
import { adminOk } from "@/lib/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/*
 * Borrar un pedido revoca el acceso: la licencia del usuario se elimina, así que
 * el spoofer deja de validar contra el servidor y el panel web queda sin clave.
 */
export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!(await adminOk(req))) return fail("admin key inválida", 401);
  const { id } = await context.params;
  const orderId = Number(id);
  if (!orderId) return fail("pedido inválido");

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return fail("pedido inexistente", 404);

  const revoked = await prisma.license.deleteMany({ where: { userId: order.userId } });
  await prisma.order.delete({ where: { id: order.id } });

  return NextResponse.json({ ok: true, orderId, revoked: revoked.count });
}
