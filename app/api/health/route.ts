import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { bankInfo } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  let db = false;
  try {
    await prisma.$queryRawUnsafe("select 1");
    db = true;
  } catch (error) {
    console.error("[health] db ping", error);
  }

  const bank = bankInfo();
  return NextResponse.json({
    ok: true,
    service: "yaguaspoof-vercel",
    method: "transfer",
    db,
    schema: db ? await hasTicketTable() : false,
    licenseSecret: Boolean(process.env.LICENSE_SECRET_HEX),
    admin: Boolean(process.env.ADMIN_KEY),
    bankReady: Boolean(bank.cbu || bank.alias),
    mail: Boolean(process.env.SMTP_USER && process.env.SMTP_PASS),
    discord:
      Boolean(process.env.DISCORD_BOT_TOKEN) && Boolean(process.env.DISCORD_ADMIN_CHANNEL_ID)
        ? "bot"
        : process.env.DISCORD_WEBHOOK_URL
          ? "webhook"
          : false,
    devGrant: process.env.DEV_GRANT === "1",
  });
}

async function hasTicketTable() {
  try {
    const rows = await prisma.$queryRawUnsafe<Array<{ n: bigint }>>(
      "select count(*) as n from information_schema.tables where table_schema = 'public' and table_name = 'Ticket'",
    );
    return Number(rows[0]?.n ?? 0) > 0;
  } catch {
    return false;
  }
}
