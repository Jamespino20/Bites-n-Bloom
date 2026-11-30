import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { isStaff } from "@/lib/admin";

// GET /api/admin/reports — sales snapshot: revenue + per-product counts
// across non-cancelled orders. Computed live; no rollup tables in v1.
export async function GET() {
  if (!(await isStaff())) {
    return NextResponse.json({ error: "Staff only." }, { status: 401 });
  }
  const orders = (await db.orm.public.Order.limit(5000).all()) as {
    id: string;
    status: string;
    total: number;
  }[];
  const live = orders.filter((o) => o.status !== "CANCELLED");
  const revenue = live.reduce((a, o) => a + o.total, 0);
  const byStatus: Record<string, number> = {};
  for (const o of live) byStatus[o.status] = (byStatus[o.status] ?? 0) + 1;
  const counts = new Map<string, { name: string; qty: number; gross: number }>();
  for (const o of live) {
    const items = (await db.orm.public.OrderItem.where({ orderId: o.id }).all()) as {
      productId: string;
      name: string;
      quantity: number;
      unitPrice: number;
    }[];
    for (const i of items) {
      const e = counts.get(i.productId) ?? { name: i.name, qty: 0, gross: 0 };
      e.qty += i.quantity;
      e.gross += i.unitPrice * i.quantity;
      counts.set(i.productId, e);
    }
  }
  const top = [...counts.values()].sort((a, b) => b.qty - a.qty).slice(0, 10);
  return NextResponse.json({
    orders: live.length,
    revenue,
    byStatus,
    top,
  });
}
