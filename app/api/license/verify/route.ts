import { NextResponse, type NextRequest } from "next/server";
import { fail, readJson } from "@/lib/api-helpers";
import { checkLicenseKey } from "@/lib/keys";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = { key?: string };

export async function POST(req: NextRequest) {
  const body = await readJson<Body>(req);
  const check = checkLicenseKey(String(body?.key ?? ""));
  return NextResponse.json({
    valid: check.valid,
    daysLeft: check.daysLeft,
    expiresAt: check.expiresAt,
    plan: check.plan,
    error: check.error,
  });
}
