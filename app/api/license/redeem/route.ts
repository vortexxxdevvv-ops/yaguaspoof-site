import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser, fail, readJson } from "@/lib/api-helpers";
import { checkLicenseKey } from "@/lib/keys";
import { licenseJson } from "@/lib/license";
import { tierName } from "@/lib/plans";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = { key?: string; hwid?: string };

export async function POST(req: NextRequest) {
  const user = await currentUser(req);
  if (!user) return fail("sesión inválida", 401);

  const body = await readJson<Body>(req);
  const key = String(body?.key ?? "").replace(/\s+/g, "");
  const check = checkLicenseKey(key);
  if (!check.valid) return fail(check.error ?? "clave inválida");

  const existing = await prisma.license.findUnique({ where: { key } });
  if (existing) {
    if (existing.userId !== user.id) return fail("esa clave ya está guardada en otra cuenta", 409);
    return NextResponse.json({ license: licenseJson(existing) });
  }

  const now = Math.floor(Date.now() / 1000);
  const days = Math.max(1, Math.ceil((check.expiresAt - now) / 86400));
  const hwid = (body?.hwid ?? req.headers.get("x-hwid") ?? "").trim() || user.lastHwid || null;
  try {
    const row = await prisma.license.create({
      data: {
        key,
        userId: user.id,
        plan: check.plan,
        planName: tierName(check.plan),
        days,
        issuedAt: new Date(now * 1000),
        expiresAt: new Date(check.expiresAt * 1000),
        hwid,
      },
    });
    return NextResponse.json({ license: licenseJson(row) });
  } catch {
    return fail("no se pudo guardar la clave", 500);
  }
}
