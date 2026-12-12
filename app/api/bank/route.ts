import { NextResponse } from "next/server";
import { bankInfo } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ bank: bankInfo() });
}
