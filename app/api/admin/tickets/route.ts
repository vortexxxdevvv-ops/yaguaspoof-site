import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { fail } from "@/lib/api-helpers";
import { adminOk } from "@/lib/admin";
import { publicOrder } from "@/lib/order";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!(await adminOk(req))) return fail("admin key invÃ¡lida", 401);

  const status = req.nextUrl.searchParams.get("status") ?? "open";
  const where = status === "all" ? {} : { status };
  const tickets = await prisma.ticket.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { user: { select: { email: true } }, order: true },
  });

  return NextResponse.json({
    tickets: tickets.map((ticket) => ({
      id: ticket.id,
      subject: ticket.subject,
      message: ticket.message,
      status: ticket.status,
      adminNote: ticket.adminNote,
      receiptName: ticket.receiptName,
      hasReceipt: Boolean(ticket.receipt),
      createdAt: Math.floor(ticket.createdAt.getTime() / 1000),
      user: ticket.user.email,
      order: ticket.order ? publicOrder(ticket.order) : null,
    })),
  });
}
