import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { fail } from "@/lib/api-helpers";
import { adminOk } from "@/lib/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!(await adminOk(req))) return fail("admin key inválida", 401);
  const { id } = await context.params;
  const ticket = await prisma.ticket.findUnique({ where: { id: Number(id) } });
  if (!ticket || !ticket.receipt) return fail("comprobante inexistente", 404);

  return new NextResponse(new Uint8Array(ticket.receipt), {
    headers: {
      "Content-Type": ticket.receiptType ?? "application/octet-stream",
      "Content-Disposition": `inline; filename="${ticket.receiptName ?? "comprobante"}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
