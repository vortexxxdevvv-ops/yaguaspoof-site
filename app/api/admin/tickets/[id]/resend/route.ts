import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { fail } from "@/lib/api-helpers";
import { adminOk } from "@/lib/admin";
import { planById } from "@/lib/plans";
import { publicUrl } from "@/lib/site";
import { sendTicketToDiscord } from "@/lib/discord";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* Reenvía un ticket al canal de Discord, por si el mensaje nunca llegó. */
export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!(await adminOk(req))) return fail("admin key inválida", 401);
  const { id } = await context.params;
  const ticketId = Number(id);
  if (!ticketId) return fail("ticket inválido");

  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    include: { user: true, order: true },
  });
  if (!ticket) return fail("ticket inexistente", 404);
  if (!ticket.order) return fail("el ticket no tiene pedido asociado", 409);

  const plan = planById(ticket.order.plan);
  const result = await sendTicketToDiscord({
    ticketId: ticket.id,
    subject: ticket.subject,
    message: ticket.message,
    email: ticket.user.email,
    userId: ticket.userId,
    hwid: ticket.order.hwid ?? ticket.user.lastHwid ?? null,
    orderCode: ticket.order.code,
    planName: plan?.name ?? ticket.order.plan,
    days: ticket.order.days,
    amount: ticket.order.amount,
    currency: ticket.order.currency,
    receipt: ticket.receipt ? Buffer.from(ticket.receipt) : null,
    receiptName: ticket.receiptName,
    receiptType: ticket.receiptType,
    publicUrl,
  });

  return NextResponse.json({ ok: result.sent, discord: result });
}
