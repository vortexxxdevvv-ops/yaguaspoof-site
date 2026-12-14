import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser, fail, readJson } from "@/lib/api-helpers";
import { daysFor, planById } from "@/lib/plans";
import { issueLicense, licenseJson } from "@/lib/license";
import { sendLicenseEmail } from "@/lib/mail";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = { planId?: string; billing?: string };

export async function POST(req: NextRequest) {
  if (process.env.DEV_GRANT !== "1") return fail("modo demo desactivado", 403);
  const user = await currentUser(req);
  if (!user) return fail("sesión inválida", 401);

  const body = await readJson<Body>(req);
  const plan = planById(String(body?.planId ?? ""));
  const billing = body?.billing === "weekly" ? "weekly" : "monthly";
  if (!plan) return fail("plan inválido");

  const isTrial = plan.monthly === 0;
  const days = isTrial ? (plan.trialDays ?? 1) : daysFor(billing);
  await prisma.order.create({
    data: {
      userId: user.id,
      plan: plan.id,
      days,
      amount: 0,
      currency: "usd",
      status: "granted",
    },
  });

  const row = await issueLicense(
    user.id,
    { id: plan.id, name: plan.name },
    days,
    null,
    isTrial ? (plan.trialHours ?? 5) * 3600 : undefined,
  );
  let delivered = false;
  try {
    delivered = (await sendLicenseEmail(user.email, row)).delivered;
  } catch (error) {
    console.error("[mail] dev grant", error);
  }
  return NextResponse.json({ license: licenseJson(row), emailed: delivered });
}
