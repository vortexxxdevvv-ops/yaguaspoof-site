import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { fail, readJson } from "@/lib/api-helpers";
import { adminOk } from "@/lib/admin";
import { planById } from "@/lib/plans";
import { issueLicense } from "@/lib/license";
import { sendLicenseEmail } from "@/lib/mail";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = { action?: "approve" | "reject"; note?: string };

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!(await adminOk(req))) return fail("admin key inválida", 401);
  const { id } = await context.params;
  const ticketId = Number(id);
  if (!ticketId) return fail("ticket inválido");

  const body = await readJson<Body>(req);
  const action = body?.action;
  if (action !== "approve" && action !== "reject") return fail("acción inválida");
  const note = String(body?.note ?? "").slice(0, 500) || null;

  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    include: { user: true, order: true },
  });
  if (!ticket) return fail("ticket inexistente", 404);

  if (action === "reject") {
    await prisma.ticket.update({
      where: { id: ticket.id },
      data: { status: "rejected", adminNote: note },
    });
    if (ticket.order && ticket.order.status === "pending_transfer") {
      await prisma.order.update({
        where: { id: ticket.order.id },
        data: { status: "rejected", note, reviewedAt: new Date() },
      });
    }
    return NextResponse.json({ ok: true, status: "rejected" });
  }

  if (ticket.status === "approved") return NextResponse.json({ ok: true, status: "approved" });
  if (!ticket.order) return fail("el ticket no tiene un pedido asociado", 409);
  if (ticket.order.status === "paid") return fail("ese pedido ya fue pagado", 409);

  const plan = planById(ticket.order.plan);
  if (!plan) return fail("plan del pedido desconocido", 409);

  const license = await issueLicense(
    ticket.userId,
    { id: plan.id, name: plan.name },
    ticket.order.days,
    ticket.order.hwid,
  );

  await prisma.$transaction([
    prisma.ticket.update({
      where: { id: ticket.id },
      data: { status: "approved", adminNote: note },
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
    console.error("[mail] admin approve", error);
  }

  return NextResponse.json({ ok: true, status: "approved", emailed, licenseKey: license.key });
}
