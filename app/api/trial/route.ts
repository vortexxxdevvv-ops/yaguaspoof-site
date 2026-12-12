import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser, fail } from "@/lib/api-helpers";
import { issueLicense, licenseJson } from "@/lib/license";
import { sendLicenseEmail } from "@/lib/mail";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const user = await currentUser(req);
  if (!user) return fail("sesión inválida", 401);

  const prior = await prisma.order.findFirst({
    where: { userId: user.id, plan: "free" },
  });
  if (prior) return fail("la prueba gratuita ya se usó en esta cuenta", 409);

  await prisma.order.create({
    data: {
      userId: user.id,
      plan: "free",
      days: 3,
      amount: 0,
      currency: "usd",
      status: "trial",
    },
  });

  const row = await issueLicense(user.id, { id: "free", name: "Prueba 3 días" }, 3);
  let delivered = false;
  try {
    delivered = (await sendLicenseEmail(user.email, row)).delivered;
  } catch (error) {
    console.error("[mail] trial", error);
  }
  return NextResponse.json({ license: licenseJson(row), emailed: delivered });
}
