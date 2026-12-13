import { createPublicKey, verify } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Interaction = {
  type: number;
  token?: string;
  application_id?: string;
  data?: { custom_id?: string; component_type?: number };
  member?: { user?: { username?: string; global_name?: string } };
  user?: { username?: string; global_name?: string };
  message?: { embeds?: Array<{ image?: { url?: string } }> };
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
  const origin = req.nextUrl.origin;
  const secret = process.env.ADMIN_KEY ?? "";

  /*
   * Discord corta la interacción a los 3 segundos. Se contesta el ACK en el
   * acto (type 6 = "pensando") y el trabajo real corre en otra invocación, que
   * al terminar edita el mensaje original con el resultado.
   */
  void fetch(`${origin}/api/discord/apply`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-ygs-apply": secret },
    body: JSON.stringify({
      ticketId,
      action,
      actor,
      applicationId: payload.application_id ?? process.env.DISCORD_APPLICATION_ID ?? "",
      interactionToken: payload.token ?? "",
      imageUrl: payload.message?.embeds?.[0]?.image?.url ?? null,
    }),
  }).catch((error) => console.error("[discord] apply dispatch", error));

  return NextResponse.json({ type: 6 });
}
