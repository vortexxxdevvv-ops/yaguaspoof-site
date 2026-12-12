import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser, fail, publicUser } from "@/lib/api-helpers";
import { allLicenses, latestLicense, licenseJson } from "@/lib/license";
import { publicOrder } from "@/lib/order";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await currentUser(req);
  if (!user) return fail("sesión inválida o vencida", 401);

  const hwid = req.headers.get("x-hwid")?.trim();
  if (hwid) {
    await prisma.user.update({ where: { id: user.id }, data: { lastHwid: hwid } });
  }

  const [licenses, latest, orders, tickets] = await Promise.all([
    allLicenses(user.id),
    latestLicense(user.id),
    prisma.order.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.ticket.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        orderId: true,
        subject: true,
        status: true,
        adminNote: true,
        receipt: true,
        createdAt: true,
      },
    }),
  ]);

  return NextResponse.json({
    user: publicUser(user),
    license: latest ? licenseJson(latest) : null,
    licenses: licenses.map(licenseJson),
    orders: orders.map(publicOrder),
    tickets: tickets.map((ticket) => ({
      id: ticket.id,
      orderId: ticket.orderId,
      subject: ticket.subject,
      status: ticket.status,
      adminNote: ticket.adminNote,
      hasReceipt: Boolean(ticket.receipt),
      createdAt: Math.floor(ticket.createdAt.getTime() / 1000),
    })),
  });
}
