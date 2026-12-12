import { NextResponse, type NextRequest } from "next/server";
import { currentUser, fail } from "@/lib/api-helpers";
import { latestLicense, licenseJson } from "@/lib/license";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await currentUser(req);
  if (!user) return fail("sesión inválida", 401);
  const row = await latestLicense(user.id);
  return NextResponse.json({ license: row ? licenseJson(row) : null });
}
