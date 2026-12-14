import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser, fail, readJson } from "@/lib/api-helpers";
import { daysFor, planById, priceFor } from "@/lib/plans";
import { bankInfo, makeOrderCode, publicUrl } from "@/lib/site";
import { publicOrder } from "@/lib/order";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = { planId?: string; billing?: string; hwid?: string };

export async function POST(req: NextRequest) {
  const user = await currentUser(req);
  if (!user) return fail("sesión inválida", 401);

  const body = await readJson<Body>(req);
  const plan = planById(String(body?.planId ?? ""));
  const billing = body?.billing === "weekly" ? "weekly" : "monthly";
  if (!plan) return fail("plan inválido");
  if (plan.monthly === 0) return fail("el plan Free se reclama desde /api/trial", 400, "use_trial");

  const days = daysFor(billing);
  const price = priceFor(plan, billing);
  const amount = Math.round(price * 100);
  const hwid = ((body?.hwid ?? req.headers.get("x-hwid") ?? "") as string).trim() || user.lastHwid || null;

  const order = await prisma.order.create({
    data: {
      code: makeOrderCode(),
      userId: user.id,
      plan: plan.id,
      days,
      amount,
      currency: process.env.BANK_CURRENCY ?? "USD",
      status: "pending_transfer",
      method: "transfer",
      hwid,
    },
  });

  return NextResponse.json({
    url: `${publicUrl}/?order=${order.code}`,
    order: publicOrder(order),
    bank: bankInfo(),
    plan: { id: plan.id, name: plan.name, days },
    price,
  });
}
