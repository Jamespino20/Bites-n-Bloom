import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { isStaff } from "@/lib/admin";

// GET /api/admin/orders?status=PENDING — staff queue, newest first.
export async function GET(req: Request) {
  if (!(await isStaff())) {
    return NextResponse.json({ error: "Staff only." }, { status: 401 });
  }
  const status = new URL(req.url).searchParams.get("status");
  const all = await db.orm.public.Order.orderBy((o) => o.createdAt.desc())
    .limit(100)
    .all();
  const rows = status ? all.filter((o) => o.status === status) : all;
  const out = [];
  for (const o of rows) {
    const items = await db.orm.public.OrderItem.where({ orderId: o.id }).all();
    out.push({
      id: o.id,
      claimCode: o.claimCode,
      guestName: o.guestName,
      status: o.status,
      total: o.total,
      createdAt: o.createdAt,
      items: items.map((i) => ({ name: i.name, quantity: i.quantity, unitPrice: i.unitPrice })),
    });
  }
  return NextResponse.json({ orders: out });
}
