import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser, fail, publicUser } from "@/lib/api-helpers";
import { allLicenses, latestLicense, licenseJson } from "@/lib/license";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await currentUser(req);
  if (!user) return fail("sesión inválida o vencida", 401);

  const hwid = req.headers.get("x-hwid")?.trim();
  if (hwid) {
    await prisma.user.update({ where: { id: user.id }, data: { lastHwid: hwid } });
  }

  const [licenses, latest] = await Promise.all([allLicenses(user.id), latestLicense(user.id)]);
  return NextResponse.json({
    user: publicUser(user),
    license: latest ? licenseJson(latest) : null,
    licenses: licenses.map(licenseJson),
  });
}
