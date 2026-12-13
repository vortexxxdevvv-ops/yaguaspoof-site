import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { fail } from "@/lib/api-helpers";
import { adminOk } from "@/lib/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!(await adminOk(req))) return fail("admin key invÃ¡lida", 401);

  const status = req.nextUrl.searchParams.get("status") ?? "all";
  const where = status === "all" ? {} : { status };
  const orders = await prisma.order.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 300,
    include: {
      user: { select: { id: true, email: true } },
      tickets: { select: { id: true, status: true } },
    },
  });

  const userIds = Array.from(new Set(orders.map((order) => order.userId)));
  const licenses = await prisma.license.findMany({
    where: { userId: { in: userIds } },
    select: { userId: true, planName: true, expiresAt: true, hwid: true },
    orderBy: { expiresAt: "desc" },
  });

  const byUser = new Map<number, { planName: string; expiresAt: number; hwid: string | null }[]>();
  for (const license of licenses) {
    const list = byUser.get(license.userId) ?? [];
    list.push({
      planName: license.planName,
      expiresAt: Math.floor(license.expiresAt.getTime() / 1000),
      hwid: license.hwid,
    });
    byUser.set(license.userId, list);
  }

  return NextResponse.json({
    orders: orders.map((order) => ({
      id: order.id,
      code: order.code,
      email: order.user.email,
      userId: order.userId,
      plan: order.plan,
      days: order.days,
      amount: order.amount,
      currency: order.currency,
      status: order.status,
      method: order.method,
      hwid: order.hwid,
      note: order.note,
      createdAt: Math.floor(order.createdAt.getTime() / 1000),
      reviewedAt: order.reviewedAt ? Math.floor(order.reviewedAt.getTime() / 1000) : null,
      tickets: order.tickets.length,
      licenses: byUser.get(order.userId) ?? [],
    })),
  });
}
