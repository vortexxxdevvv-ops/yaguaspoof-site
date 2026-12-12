import { NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";
import { prisma } from "@/lib/db";
import { issueLicense } from "@/lib/license";
import { sendLicenseEmail } from "@/lib/mail";
import { planById } from "@/lib/plans";
import { stripe } from "@/lib/stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const payload = await req.text();
  const signature = req.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET ?? "";

  let event: Stripe.Event;
  try {
    if (stripe && secret && signature) {
      event = stripe.webhooks.constructEvent(payload, signature, secret);
    } else {
      event = JSON.parse(payload) as Stripe.Event;
    }
  } catch (error) {
    console.error("[stripe] webhook inválido", error);
    return NextResponse.json({ error: "webhook inválido" }, { status: 400 });
  }

  if (event.type !== "checkout.session.completed") {
    return NextResponse.json({ received: true });
  }

  const session = event.data.object as Stripe.Checkout.Session;
  const orderId = Number(session.metadata?.orderId ?? 0);
  if (!orderId) return NextResponse.json({ received: true });

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.status === "paid") return NextResponse.json({ received: true });

  const user = await prisma.user.findUnique({ where: { id: order.userId } });
  if (!user) return NextResponse.json({ received: true });

  const plan = planById(order.plan);
  const row = await issueLicense(
    user.id,
    { id: order.plan, name: plan?.name ?? order.plan },
    order.days,
    order.hwid,
  );
  await prisma.order.update({ where: { id: order.id }, data: { status: "paid" } });

  try {
    await sendLicenseEmail(user.email, row);
  } catch (error) {
    console.error("[mail] stripe", error);
  }

  return NextResponse.json({ received: true });
}
