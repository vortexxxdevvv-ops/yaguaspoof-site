import { NextResponse } from "next/server";
import { PLANS } from "@/lib/plans";
import { blueRate, roundArs } from "@/lib/dolar";

export const runtime = "nodejs";
export const revalidate = 3600;

export async function GET() {
  const blue = await blueRate();
  const plans = PLANS.map((plan) => {
    const weeklyArs = plan.weekly > 0 ? roundArs(plan.weekly * blue.rate) : 0;
    const monthlyArs = plan.monthly > 0 ? roundArs(plan.monthly * blue.rate) : 0;
    const base = plan.features.filter((f) => !f.startsWith("ARS "));
    const features =
      weeklyArs > 0
        ? [
            ...base,
            `ARS ${weeklyArs.toLocaleString("es-AR")} por semana · ${monthlyArs.toLocaleString("es-AR")} por mes`,
          ]
        : base;
    return { ...plan, weeklyArs, monthlyArs, features };
  });

  return NextResponse.json({
    currency: "$",
    plans,
    devGrant: process.env.DEV_GRANT === "1",
    blue: { rate: blue.rate, source: blue.source, updatedAt: blue.updatedAt },
  });
}
