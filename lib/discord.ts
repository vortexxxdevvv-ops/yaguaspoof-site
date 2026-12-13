const COLORS = { pending: 0xf6b40e, paid: 0x9ff0e0, rejected: 0xff8f9a };

export type TicketNotice = {
  ticketId: number;
  subject: string;
  message: string;
  email: string;
  userId: number;
  hwid: string | null;
  orderCode: string | null;
  planName: string | null;
  days: number | null;
  amount: number | null;
  currency: string | null;
  receipt: Buffer | null;
  receiptName: string | null;
  receiptType: string | null;
  publicUrl: string;
};

const STATE_LABEL: Record<string, string> = {
  pending_transfer: "pendiente",
  paid: "pagado",
  rejected: "rechazado",
  trial: "prueba",
};

export function ticketEmbed(notice: TicketNotice, orderStatus = "pending_transfer") {
  const fields = [
    { name: "cuenta", value: notice.email, inline: true },
    { name: "usuario", value: `#${notice.userId}`, inline: true },
    { name: "ticket", value: `#${notice.ticketId}`, inline: true },
    { name: "pedido", value: notice.orderCode ?? "—", inline: true },
    {
      name: "plan",
      value: notice.planName ? `${notice.planName} · ${notice.days ?? 0} días` : "—",
      inline: true,
    },
    {
      name: "monto",
      value:
        notice.amount === null
          ? "—"
          : `${(notice.currency ?? "USD").toUpperCase()} ${(notice.amount / 100).toFixed(2)}`,
      inline: true,
    },
    { name: "HWID", value: "`" + (notice.hwid || "sin HWID registrado") + "`", inline: false },
    { name: "estado", value: STATE_LABEL[orderStatus] ?? orderStatus, inline: true },
  ];

  return {
    title: `Comprobante · ${notice.subject.slice(0, 200)}`,
    description: notice.message.slice(0, 1500) || "(sin mensaje)",
    color: COLORS.pending,
    fields,
    footer: { text: "Aprobá o rechazá con los botones de abajo" },
    timestamp: new Date().toISOString(),
    url: notice.orderCode ? `${notice.publicUrl}/?order=${notice.orderCode}` : notice.publicUrl,
    ...(notice.receipt && notice.receipt.length > 0
      ? { image: { url: "attachment://" + (notice.receiptName ?? "comprobante") } }
      : {}),
  };
}

export function ticketButtons(ticketId: number) {
  return [
    {
      type: 1,
      components: [
        {
          type: 2,
          style: 3,
          label: "Aprobar y emitir",
          custom_id: `ygs:approve:${ticketId}`,
          emoji: { name: "✅" },
        },
        {
          type: 2,
          style: 4,
          label: "Rechazar",
          custom_id: `ygs:reject:${ticketId}`,
          emoji: { name: "⛔" },
        },
      ],
    },
  ];
}

function botConfig() {
  const token = process.env.DISCORD_BOT_TOKEN ?? "";
  const channel = process.env.DISCORD_ADMIN_CHANNEL_ID ?? "";
  return token && channel ? { token, channel } : null;
}

/*
 * Manda el comprobante al canal de admin. Con bot, el mensaje lleva botones y
 * la aprobación solo ocurre desde Discord. Sin bot cae al webhook simple.
 */
export async function sendTicketToDiscord(notice: TicketNotice) {
  const bot = botConfig();
  const webhook = process.env.DISCORD_WEBHOOK_URL ?? "";
  if (!bot && !webhook) return { sent: false, reason: "no_config" };

  const embed = ticketEmbed(notice);

  if (bot) {
    const form = new FormData();
    const payload: Record<string, unknown> = {
      embeds: [embed],
      components: ticketButtons(notice.ticketId),
    };
    if (notice.receipt && notice.receipt.length > 0) {
      form.set(
        "files[0]",
        new Blob([new Uint8Array(notice.receipt)], { type: notice.receiptType ?? "application/octet-stream" }),
        notice.receiptName ?? "comprobante",
      );
    }
    form.set("payload_json", JSON.stringify(payload));
    try {
      const res = await fetch(`https://discord.com/api/v10/channels/${bot.channel}/messages`, {
        method: "POST",
        headers: { Authorization: `Bot ${bot.token}` },
        signal: AbortSignal.timeout(8000),
        body: form,
      });
      if (!res.ok) console.error("[discord] bot message", res.status, await res.text().catch(() => ""));
      return { sent: res.ok, status: res.status, mode: "bot" };
    } catch (error) {
      console.error("[discord] bot fetch", error);
      return { sent: false, reason: "fetch_failed" };
    }
  }

  const form = new FormData();
  if (notice.receipt && notice.receipt.length > 0) {
    form.set(
      "files[0]",
      new Blob([new Uint8Array(notice.receipt)], { type: notice.receiptType ?? "application/octet-stream" }),
      notice.receiptName ?? "comprobante",
    );
  }
  form.set("payload_json", JSON.stringify({ username: "YaguaSpoof", embeds: [embed] }));
  try {
    const res = await fetch(webhook, { method: "POST", body: form, signal: AbortSignal.timeout(8000) });
    return { sent: res.ok, status: res.status, mode: "webhook" };
  } catch (error) {
    console.error("[discord] webhook", error);
    return { sent: false, reason: "fetch_failed" };
  }
}
