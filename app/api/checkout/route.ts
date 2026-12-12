import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser, fail, readJson } from "@/lib/api-helpers";
import { daysFor, planById, priceFor } from "@/lib/plans";
import { publicUrl, stripe, stripeCurrency } from "@/lib/stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = { planId?: string; billing?: string; hwid?: string };

export async function POST(req: NextRequest) {
  const user = await currentUser(req);
  if (!user) return fail("sesión inválida", 401);

  const body = await readJson<Body>(req);
  const plan = planById(String(body?.planId ?? ""));
  const billing = body?.billing === "yearly" ? "yearly" : "monthly";
  if (!plan) return fail("plan inválido");
  if (plan.monthly === 0) return fail("el plan Free se reclama desde /api/trial", 400, "use_trial");
  if (!stripe) {
    return NextResponse.json(
      {
        error: "Stripe no está configurado en el servidor.",
        code: "stripe_not_configured",
        devGrant: process.env.DEV_GRANT === "1",
      },
      { status: 503 },
    );
  }

  const days = daysFor(billing);
  const amount = Math.round(priceFor(plan, billing) * 100);
  const hwid = ((body?.hwid ?? req.headers.get("x-hwid") ?? "") as string).trim() || user.lastHwid || null;

  const order = await prisma.order.create({
    data: {
      userId: user.id,
      plan: plan.id,
      days,
      amount,
      currency: stripeCurrency,
      status: "pending",
      hwid,
    },
  });

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: user.email,
      client_reference_id: String(user.id),
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: stripeCurrency,
            unit_amount: amount,
            product_data: {
              name: `YaguaSpoof — ${plan.name}`,
              description: `${days} días · ${billing === "yearly" ? "facturación anual" : "facturación mensual"}`,
            },
          },
        },
      ],
      success_url: `${publicUrl}/?paid=1&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${publicUrl}/?canceled=1`,
      metadata: {
        orderId: String(order.id),
        userId: String(user.id),
        planId: plan.id,
        billing,
      },
    });

    await prisma.order.update({
      where: { id: order.id },
      data: { stripeSession: session.id },
    });
    return NextResponse.json({ url: session.url, orderId: order.id });
  } catch (error) {
    console.error("[stripe] checkout", error);
    await prisma.order.update({ where: { id: order.id }, data: { status: "failed" } });
    return fail("Stripe rechazó la sesión de pago", 502);
  }
}
