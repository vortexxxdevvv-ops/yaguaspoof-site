const COLORS = { pending: 0xf6b40e, paid: 0x9ff0e0, rejected: 0xff8f9a };

export type TicketNotice = {
  ticketId: number;
  subject: string;
  message: string;
  email: string;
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

export async function sendTicketToDiscord(notice: TicketNotice) {
  const url = process.env.DISCORD_WEBHOOK_URL ?? "";
  if (!url) return { sent: false, reason: "no_webhook" };

  const fields = [
    { name: "cuenta", value: notice.email, inline: true },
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
    { name: "ticket", value: `#${notice.ticketId}`, inline: true },
  ];

  const payload: Record<string, unknown> = {
    username: "YaguaSpoof",
    embeds: [
      {
        title: `Comprobante · ${notice.subject.slice(0, 200)}`,
        description: notice.message.slice(0, 1500) || "(sin mensaje)",
        color: COLORS.pending,
        fields,
        footer: { text: "Aprobá desde el panel de admin" },
        timestamp: new Date().toISOString(),
        url: notice.orderCode ? `${notice.publicUrl}/?order=${notice.orderCode}` : notice.publicUrl,
      },
    ],
  };

  const form = new FormData();
  if (notice.receipt && notice.receipt.length > 0) {
    const blob = new Blob([new Uint8Array(notice.receipt)], {
      type: notice.receiptType ?? "application/octet-stream",
    });
    form.set("files[0]", blob, notice.receiptName ?? "comprobante");
    (payload.embeds as Array<Record<string, unknown>>)[0].image = { url: "attachment://" + (notice.receiptName ?? "comprobante") };
  }
  form.set("payload_json", JSON.stringify(payload));

  try {
    const res = await fetch(url, { method: "POST", body: form });
    return { sent: res.ok, status: res.status };
  } catch (error) {
    console.error("[discord] webhook", error);
    return { sent: false, reason: "fetch_failed" };
  }
}
