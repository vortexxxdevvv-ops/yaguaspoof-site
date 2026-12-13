import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser, fail } from "@/lib/api-helpers";
import { planById } from "@/lib/plans";
import { publicUrl } from "@/lib/site";
import { sendTicketToDiscord } from "@/lib/discord";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_RECEIPT = 4 * 1024 * 1024;
const ALLOWED = new Set(["image/png", "image/jpeg", "image/webp", "application/pdf"]);

export async function POST(req: NextRequest) {
  const user = await currentUser(req);
  if (!user) return fail("sesión inválida", 401);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail("formulario inválido");
  }

  const orderId = Number(form.get("orderId"));
  const message = String(form.get("message") ?? "").slice(0, 2000);
  const subject = String(form.get("subject") ?? "").slice(0, 120);
  const receipt = form.get("receipt");

  if (!orderId) return fail("falta el pedido");
  if (!message.trim()) return fail("contanos algo en el ticket");
  if (!receipt || typeof receipt === "string") return fail("adjuntá el comprobante");

  const file = receipt as File;
  if (!ALLOWED.has(file.type)) return fail("el comprobante tiene que ser PNG, JPG, WEBP o PDF");
  if (file.size <= 0 || file.size > MAX_RECEIPT) return fail("el comprobante supera 4 MB");

  const order = await prisma.order.findFirst({ where: { id: orderId, userId: user.id } });
  if (!order) return fail("pedido inexistente", 404);
  if (order.status !== "pending_transfer") return fail("ese pedido ya no está pendiente", 409);

  const bytes = Buffer.from(await file.arrayBuffer());
  const ticket = await prisma.ticket.create({
    data: {
      userId: user.id,
      orderId: order.id,
      subject: subject.trim() || `Comprobante ${order.code ?? order.id}`,
      message,
      status: "open",
      receipt: bytes,
      receiptName: file.name.slice(0, 120),
      receiptType: file.type,
    },
  });

  const plan = planById(order.plan);
  try {
    /* Se espera la publicación: en serverless el trabajo que queda suelto
       después de responder se corta antes de llegar a Discord. */
    await sendTicketToDiscord({
      ticketId: ticket.id,
      subject: ticket.subject,
      message,
      email: user.email,
      userId: user.id,
      hwid: order.hwid ?? user.lastHwid ?? null,
      orderCode: order.code,
      planName: plan?.name ?? order.plan,
      days: order.days,
      amount: order.amount,
      currency: order.currency,
      receipt: bytes,
      receiptName: ticket.receiptName,
      receiptType: ticket.receiptType,
      publicUrl,
    });
  } catch (error) {
    console.error("[discord] ticket", error);
  }

  return NextResponse.json({
    ticket: {
      id: ticket.id,
      status: ticket.status,
      orderId: ticket.orderId,
      subject: ticket.subject,
      createdAt: Math.floor(ticket.createdAt.getTime() / 1000),
    },
    orderCode: order.code,
  });
}
