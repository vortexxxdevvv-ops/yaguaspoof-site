import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { fail, readJson } from "@/lib/api-helpers";
import { checkLicenseKey } from "@/lib/keys";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = { key?: string; hwid?: string };

/*
 * Chequeo en línea que hace el host al arrancar. La firma no alcanza: si el
 * admin borró el pedido, la licencia ya no existe en la base y el spoofer se
 * tiene que apagar.
 */
export async function POST(req: NextRequest) {
  const body = await readJson<Body>(req);
  const key = String(body?.key ?? "").replace(/\s+/g, "");
  const hwid = String(body?.hwid ?? "").trim().slice(0, 160);
  if (!key) return fail("falta la clave");

  const check = checkLicenseKey(key);
  if (!check.valid) {
    return NextResponse.json({ valid: false, reason: check.error ?? "clave inválida" });
  }

  const row = await prisma.license.findUnique({ where: { key } });
  if (!row) {
    return NextResponse.json({ valid: false, reason: "revocada" });
  }
  if (row.hwid && hwid && row.hwid !== hwid) {
    return NextResponse.json({ valid: false, reason: "licencia de otro equipo" });
  }
  if (row.expiresAt.getTime() <= Date.now()) {
    return NextResponse.json({ valid: false, reason: "vencida" });
  }

  return NextResponse.json({
    valid: true,
    plan: row.plan,
    planName: row.planName,
    daysLeft: Math.ceil((row.expiresAt.getTime() - Date.now()) / 86400000),
    expiresAt: Math.floor(row.expiresAt.getTime() / 1000),
  });
}
