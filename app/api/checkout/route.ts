import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser, fail, readJson } from "@/lib/api-helpers";
import { daysFor, planById, priceFor, priceForArs } from "@/lib/plans";
import { bankInfo, makeOrderCode, publicUrl } from "@/lib/site";
import { publicOrder } from "@/lib/order";
import { blueRate, roundArs } from "@/lib/dolar";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = { planId?: string; billing?: string; hwid?: string; currency?: string };

export async function POST(req: NextRequest) {
  const user = await currentUser(req);
  if (!user) return fail("sesión inválida", 401);

  const body = await readJson<Body>(req);
  const plan = planById(String(body?.planId ?? ""));
  const billing = body?.billing === "weekly" ? "weekly" : "monthly";
  const wantsArs = String(body?.currency ?? "").toUpperCase() === "ARS";
  if (!plan) return fail("plan inválido");
  if (plan.monthly === 0) return fail("el plan Free se reclama desde /api/trial", 400, "use_trial");

  const days = daysFor(billing);

  /* En pesos se cobra la cotización del blue del momento del pedido, no la de
     la lista: el comprobante y el ticket tienen que decir lo mismo. */
  let amount: number;
  let currency: string;
  if (wantsArs) {
    const blue = await blueRate();
    const ars = roundArs(priceFor(plan, billing) * blue.rate) || priceForArs(plan, billing);
    amount = Math.round(ars * 100);
    currency = "ARS";
  } else {
    amount = Math.round(priceFor(plan, billing) * 100);
    currency = "USD";
  }

  const hwid = ((body?.hwid ?? req.headers.get("x-hwid") ?? "") as string).trim() || user.lastHwid || null;

  const order = await prisma.order.create({
    data: {
      code: makeOrderCode(),
      userId: user.id,
      plan: plan.id,
      days,
      amount,
      currency,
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
    price: amount / 100,
    currency,
  });
}
