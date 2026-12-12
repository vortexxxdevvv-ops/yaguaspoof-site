import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { fail, readJson } from "@/lib/api-helpers";
import { checkLicenseKey } from "@/lib/keys";
import { licenseJson } from "@/lib/license";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = { key?: string; hwid?: string };

export async function POST(req: NextRequest) {
  const body = await readJson<Body>(req);
  const key = String(body?.key ?? "").replace(/\s+/g, "");
  const hwid = String(body?.hwid ?? "").trim().slice(0, 160);
  if (!hwid) return fail("falta el HWID del equipo");

  const check = checkLicenseKey(key);
  if (!check.valid) return fail(check.error ?? "clave inválida");

  const row = await prisma.license.findUnique({ where: { key } });
  if (!row) return fail("esa clave no fue emitida en yagua.store; canjeala primero en tu cuenta", 404);
  if (row.hwid && row.hwid !== hwid) {
    return fail("esa licencia ya está atada a otro equipo", 409, "hwid_mismatch");
  }

  const updated = row.hwid
    ? row
    : await prisma.license.update({ where: { id: row.id }, data: { hwid } });
  await prisma.user.update({ where: { id: row.userId }, data: { lastHwid: hwid } });

  return NextResponse.json({ ok: true, license: licenseJson(updated) });
}
