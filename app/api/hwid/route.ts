import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser, fail, readJson } from "@/lib/api-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = { hwid?: string };

/*
 * El panel del spoofer registra acá el HWID del equipo. Queda en la cuenta y en
 * los pedidos pendientes, así la clave se emite ya atada a esa máquina y no
 * arranca en ninguna otra.
 */
export async function POST(req: NextRequest) {
  const user = await currentUser(req);
  if (!user) return fail("sesión inválida", 401);

  const body = await readJson<Body>(req);
  const hwid = String(body?.hwid ?? req.headers.get("x-hwid") ?? "").trim().slice(0, 160);
  if (!hwid || hwid.length < 8) return fail("HWID inválido");

  await prisma.user.update({ where: { id: user.id }, data: { lastHwid: hwid } });

  const orders = await prisma.order.updateMany({
    where: { userId: user.id, status: "pending_transfer" },
    data: { hwid },
  });

  return NextResponse.json({ ok: true, hwid, orders: orders.count });
}

export async function GET(req: NextRequest) {
  const user = await currentUser(req);
  if (!user) return fail("sesión inválida", 401);
  return NextResponse.json({ hwid: user.lastHwid });
}
