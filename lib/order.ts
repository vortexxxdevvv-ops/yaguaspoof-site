import type { Order } from "@prisma/client";

export function publicOrder(order: Order) {
  return {
    id: order.id,
    code: order.code,
    plan: order.plan,
    days: order.days,
    amount: order.amount,
    currency: order.currency,
    status: order.status,
    method: order.method,
    note: order.note,
    hwid: order.hwid,
    createdAt: Math.floor(order.createdAt.getTime() / 1000),
    reviewedAt: order.reviewedAt ? Math.floor(order.reviewedAt.getTime() / 1000) : null,
  };
}
