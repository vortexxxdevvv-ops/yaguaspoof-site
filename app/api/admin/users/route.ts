import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { fail } from "@/lib/api-helpers";
import { adminOk } from "@/lib/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!(await adminOk(req))) return fail("admin key invÃ¡lida", 401);

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    take: 300,
    include: {
      _count: { select: { licenses: true, orders: true, tickets: true } },
      licenses: { select: { planName: true, expiresAt: true, hwid: true }, orderBy: { expiresAt: "desc" } },
    },
  });

  return NextResponse.json({
    users: users.map((user) => ({
      id: user.id,
      email: user.email,
      lastHwid: user.lastHwid,
      createdAt: Math.floor(user.createdAt.getTime() / 1000),
      counts: user._count,
      licenses: user.licenses.map((license) => ({
        planName: license.planName,
        expiresAt: Math.floor(license.expiresAt.getTime() / 1000),
        hwid: license.hwid,
      })),
    })),
  });
}
