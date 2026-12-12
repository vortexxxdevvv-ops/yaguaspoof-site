import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "yaguaspoof-vercel",
    stripe: Boolean(process.env.STRIPE_SECRET_KEY),
    mail: Boolean(process.env.SMTP_USER),
    devGrant: process.env.DEV_GRANT === "1",
    db: Boolean(process.env.DATABASE_URL),
  });
}
