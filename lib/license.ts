import type { License } from "@prisma/client";
import { prisma } from "./db";
import { licenseKey } from "./keys";
import type { Plan } from "./plans";

export function licenseJson(row: License) {
  const now = Math.floor(Date.now() / 1000);
  const expiresAt = Math.floor(row.expiresAt.getTime() / 1000);
  const issuedAt = Math.floor(row.issuedAt.getTime() / 1000);
  return {
    key: row.key,
    plan: row.plan,
    planName: row.planName,
    days: row.days,
    issuedAt,
    expiresAt,
    device: row.hwid,
    active: expiresAt > now,
  };
}

export async function latestLicense(userId: number) {
  return prisma.license.findFirst({
    where: { userId },
    orderBy: [{ expiresAt: "desc" }, { id: "desc" }],
  });
}

export async function allLicenses(userId: number) {
  return prisma.license.findMany({
    where: { userId },
    orderBy: [{ expiresAt: "desc" }, { id: "desc" }],
  });
}

export async function issueLicense(
  userId: number,
  plan: Pick<Plan, "id" | "name">,
  days: number,
  hwid?: string | null,
  seconds?: number,
) {
  const now = Math.floor(Date.now() / 1000);
  const latest = await latestLicense(userId);
  const latestExpiry = latest ? Math.floor(latest.expiresAt.getTime() / 1000) : 0;
  const base = latestExpiry > now ? latestExpiry : now;
  const expiresAt = base + (seconds ?? days * 86400);
  const key = licenseKey(expiresAt, plan.id);
  return prisma.license.create({
    data: {
      key,
      userId,
      plan: plan.id,
      planName: plan.name,
      days,
      issuedAt: new Date(now * 1000),
      expiresAt: new Date(expiresAt * 1000),
      hwid: hwid?.trim() || null,
    },
  });
}
