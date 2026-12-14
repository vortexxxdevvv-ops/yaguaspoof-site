import { NextResponse } from "next/server";
import { PLANS } from "@/lib/plans";
import { blueRate, roundArs } from "@/lib/dolar";

export const runtime = "nodejs";
export const revalidate = 3600;

const EN: Record<string, string[]> = {
  free: ["5-hour trial", "The 6 base surfaces", "Per-seat activation", "Reverts on reboot"],
  standard: [
    "All base surfaces",
    "Before / after identities",
    "Trace cleaning",
    "Key to your Gmail account",
    "Stacking renewal",
  ],
  pro: [
    "Everything in Standard",
    "Permanent mode",
    "Priority on builds and signatures",
    "Direct support",
    "Use on your main machine",
  ],
};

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
    const featuresEn = EN[plan.id]
      ? weeklyArs > 0
        ? [
            ...EN[plan.id],
            `ARS ${weeklyArs.toLocaleString("en-US")} per week · ${monthlyArs.toLocaleString("en-US")} per month`,
          ]
        : EN[plan.id]
      : [];
    return { ...plan, weeklyArs, monthlyArs, features, featuresEn };
  });

  return NextResponse.json({
    currency: "$",
    plans,
    devGrant: process.env.DEV_GRANT === "1",
    blue: { rate: blue.rate, source: blue.source, updatedAt: blue.updatedAt },
  });
}
