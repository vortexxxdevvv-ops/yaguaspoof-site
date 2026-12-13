import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { approveTicket, rejectTicket } from "@/lib/approve";
import { ticketEmbed, ticketButtons, type TicketNotice } from "@/lib/discord";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = {
  ticketId?: number;
  action?: "approve" | "reject";
  actor?: string;
  applicationId?: string;
  interactionToken?: string;
  imageUrl?: string | null;
};

/* Reconstruye el comprobante desde la base para el mensaje ya aprobado. */
async function embedFor(ticketId: number, state: string, color: number, imageUrl: string | null) {
  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    include: { user: true, order: true },
  });
  if (!ticket || !ticket.order) return { title: "Comprobante", description: state, color, fields: [] };

  const notice: TicketNotice = {
    ticketId: ticket.id,
    subject: ticket.subject,
    message: ticket.message,
    email: ticket.user.email,
    userId: ticket.userId,
    hwid: ticket.order.hwid ?? ticket.user.lastHwid ?? null,
    orderCode: ticket.order.code,
    planName: ticket.order.plan,
    days: ticket.order.days,
    amount: ticket.order.amount,
    currency: ticket.order.currency,
    receipt: null,
    receiptName: null,
    receiptType: null,
    publicUrl: process.env.PUBLIC_URL ?? "https://yagua.store",
  };

  const embed = ticketEmbed(notice);
  const fields = (embed.fields ?? []).map((field) =>
    field.name === "estado" ? { ...field, value: ticket.order!.status } : field,
  );
  fields.push({ name: "resultado", value: state, inline: false });
  return {
    ...embed,
    fields,
    color,
    footer: { text: state },
    ...(imageUrl ? { image: { url: imageUrl } } : {}),
  };
}

async function patchOriginal(applicationId: string, token: string, data: unknown) {
  const res = await fetch(
    `https://discord.com/api/v10/webhooks/${applicationId}/${token}/messages/@original`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(8000),
    },
  );
  if (!res.ok) console.error("[discord] patch", res.status, await res.text().catch(() => ""));
  return res.ok;
}

export async function POST(req: NextRequest) {
  /* Invocación interna: la llama /api/discord/interactions después de
     contestarle a Discord. Nunca llega desde afuera. */
  const secret = req.headers.get("x-ygs-apply") ?? "";
  const expected = process.env.ADMIN_KEY ?? "";
  if (!expected || secret !== expected) {
    return NextResponse.json({ error: "no autorizado" }, { status: 401 });
  }

  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "json inválido" }, { status: 400 });
  }

  const ticketId = Number(body.ticketId);
  const action = body.action === "reject" ? "reject" : "approve";
  const actor = body.actor ?? "discord";
  const applicationId = body.applicationId ?? process.env.DISCORD_APPLICATION_ID ?? "";
  const interactionToken = body.interactionToken ?? "";
  const imageUrl = body.imageUrl ?? null;

  if (!ticketId) return NextResponse.json({ error: "ticket inválido" }, { status: 400 });

  const result =
    action === "approve"
      ? await approveTicket(ticketId, null, `discord:${actor}`)
      : await rejectTicket(ticketId, null, `discord:${actor}`);

  const approved = action === "approve";
  const state = !result.ok
    ? `no se pudo ${approved ? "aprobar" : "rechazar"}: ${result.error}`
    : approved
      ? result.already
        ? `ya estaba aprobado · ${actor}`
        : `aprobado por ${actor}${result.licenseKey ? " · clave emitida" : ""}`
      : result.already
        ? `ya estaba rechazado · ${actor}`
        : `rechazado por ${actor}`;

  const color = !result.ok ? 0xff8f9a : approved ? 0x9ff0e0 : 0xff8f9a;
  const embed = await embedFor(ticketId, state, color, imageUrl);

  if (applicationId && interactionToken) {
    await patchOriginal(applicationId, interactionToken, { embeds: [embed], components: [] });
  }

  return NextResponse.json({ ok: result.ok, state, licenseKey: result.ok ? result.licenseKey ?? null : null });
}
