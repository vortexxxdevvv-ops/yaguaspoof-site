import { NextResponse } from "next/server";
import { bankInfo } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const bank = bankInfo();
  return NextResponse.json({
    ok: true,
    service: "yaguaspoof-vercel",
    method: "transfer",
    admin: Boolean(process.env.ADMIN_KEY),
    bankReady: Boolean(bank.cbu || bank.alias),
    mail: Boolean(process.env.SMTP_USER),
    devGrant: process.env.DEV_GRANT === "1",
    db: Boolean(process.env.DATABASE_URL),
  });
}
