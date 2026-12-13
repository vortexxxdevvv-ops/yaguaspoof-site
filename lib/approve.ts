import { prisma } from "./db";
import { planById } from "./plans";
import { issueLicense } from "./license";
import { sendLicenseEmail } from "./mail";

export type ApproveResult =
  | { ok: true; already?: boolean; licenseKey?: string; emailed?: boolean; email?: string }
  | { ok: false; error: string };

/* Emite la licencia del pedido y cierra el ticket. La llama el bot de Discord. */
export async function approveTicket(ticketId: number, note: string | null, actor: string): Promise<ApproveResult> {
  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    include: { user: true, order: true },
  });
  if (!ticket) return { ok: false, error: "ticket inexistente" };
  if (ticket.status === "approved") return { ok: true, already: true, email: ticket.user.email };
  if (!ticket.order) return { ok: false, error: "el ticket no tiene un pedido asociado" };
  if (ticket.order.status === "paid") return { ok: false, error: "ese pedido ya fue pagado" };

  const plan = planById(ticket.order.plan);
  if (!plan) return { ok: false, error: "plan del pedido desconocido" };

  const license = await issueLicense(
    ticket.userId,
    { id: plan.id, name: plan.name },
    ticket.order.days,
    ticket.order.hwid ?? ticket.user.lastHwid ?? null,
  );

  await prisma.$transaction([
    prisma.ticket.update({
      where: { id: ticket.id },
      data: { status: "approved", adminNote: `${note ? note + " · " : ""}aprobado por ${actor}`.slice(0, 500) },
    }),
    prisma.order.update({
      where: { id: ticket.order.id },
      data: { status: "paid", note, reviewedAt: new Date() },
    }),
  ]);

  let emailed = false;
  try {
    emailed = (await sendLicenseEmail(ticket.user.email, license)).delivered;
  } catch (error) {
    console.error("[mail] approve", error);
  }

  return { ok: true, licenseKey: license.key, emailed, email: ticket.user.email };
}

export async function rejectTicket(ticketId: number, note: string | null, actor: string): Promise<ApproveResult> {
  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    include: { order: true },
  });
  if (!ticket) return { ok: false, error: "ticket inexistente" };
  if (ticket.status === "rejected") return { ok: true, already: true };

  await prisma.ticket.update({
    where: { id: ticket.id },
    data: { status: "rejected", adminNote: `${note ? note + " · " : ""}rechazado por ${actor}`.slice(0, 500) },
  });
  if (ticket.order && ticket.order.status === "pending_transfer") {
    await prisma.order.update({
      where: { id: ticket.order.id },
      data: { status: "rejected", note, reviewedAt: new Date() },
    });
  }
  return { ok: true };
}
