import { createPublicKey, verify } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { approveTicket, rejectTicket } from "@/lib/approve";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Embed = {
  title?: string;
  description?: string;
  color?: number;
  fields?: { name: string; value: string; inline?: boolean }[];
  footer?: { text: string };
  timestamp?: string;
  url?: string;
  image?: { url: string };
};

type Interaction = {
  type: number;
  data?: {
    custom_id?: string;
    component_type?: number;
  };
  member?: { user?: { username?: string; global_name?: string } };
  user?: { username?: string; global_name?: string };
  message?: { embeds?: Embed[] };
};

function signatureOk(body: string, signature: string | null, timestamp: string | null) {
  const hex = process.env.DISCORD_PUBLIC_KEY ?? "";
  if (!/^[0-9a-f]{64}$/i.test(hex) || !signature || !timestamp) return false;
  try {
    /* La clave pública viene cruda: hay que envolverla en el prefijo SPKI de Ed25519. */
    const spki = Buffer.concat([
      Buffer.from("302a300506032b6570032100", "hex"),
      Buffer.from(hex, "hex"),
    ]);
    const key = createPublicKey({ key: spki, format: "der", type: "spki" });
    return verify(
      null,
      Buffer.concat([Buffer.from(timestamp, "utf8"), Buffer.from(body, "utf8")]),
      key,
      Buffer.from(signature, "hex"),
    );
  } catch {
    return false;
  }
}

function actorName(payload: Interaction) {
  const user = payload.member?.user ?? payload.user;
  return user?.global_name || user?.username || "admin";
}

function ephemeral(message: string) {
  return NextResponse.json({ type: 4, data: { content: message, flags: 64 } });
}

function updatedEmbed(original: Embed | undefined, state: string, color: number): Embed {
  const base: Embed = original ? { ...original } : { title: "Comprobante" };
  const fields = (base.fields ?? []).filter((field) => field.name !== "resultado");
  fields.push({ name: "resultado", value: state, inline: false });
  base.fields = fields;
  base.color = color;
  base.footer = { text: state };
  return base;
}

export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = req.headers.get("x-signature-ed25519");
  const timestamp = req.headers.get("x-signature-timestamp");
  if (!signatureOk(body, signature, timestamp)) {
    return new NextResponse("invalid request signature", { status: 401 });
  }

  let payload: Interaction;
  try {
    payload = JSON.parse(body) as Interaction;
  } catch {
    return new NextResponse("bad json", { status: 400 });
  }

  if (payload.type === 1) return NextResponse.json({ type: 1 });
  if (payload.type !== 3) return NextResponse.json({ type: 1 });

  const customId = payload.data?.custom_id ?? "";
  const match = /^ygs:(approve|reject):(\d+)$/.exec(customId);
  if (!match) return ephemeral("botón desconocido");
  const action = match[1] as "approve" | "reject";
  const ticketId = Number(match[2]);
  const actor = actorName(payload);

  const result =
    action === "approve"
      ? await approveTicket(ticketId, null, `discord:${actor}`)
      : await rejectTicket(ticketId, null, `discord:${actor}`);

  if (!result.ok) {
    return ephemeral(`no se pudo ${action === "approve" ? "aprobar" : "rechazar"} el ticket #${ticketId}: ${result.error}`);
  }

  const approved = action === "approve";
  const state = approved
    ? result.already
      ? `ya estaba aprobado · ${actor}`
      : `aprobado por ${actor}${result.licenseKey ? " · clave emitida" : ""}`
    : result.already
      ? `ya estaba rechazado · ${actor}`
      : `rechazado por ${actor}`;

  return NextResponse.json({
    type: 7,
    data: {
      embeds: [updatedEmbed(payload.message?.embeds?.[0], state, approved ? 0x9ff0e0 : 0xff8f9a)],
      components: [],
    },
  });
}
