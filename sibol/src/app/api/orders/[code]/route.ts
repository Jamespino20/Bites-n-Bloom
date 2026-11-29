import { NextResponse } from "next/server";
import { db } from "@/prisma/db";

// GET /api/orders/[code] — public tracking by claim code (no token needed;
// only status + items + total are exposed, never the claim token).
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;
  const order = await db.orm.public.Order.where({
    claimCode: code.toUpperCase(),
  }).first();
  if (!order) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  const items = await db.orm.public.OrderItem.where({ orderId: order.id }).all();
  return NextResponse.json({
    claimCode: order.claimCode,
    status: order.status,
    total: order.total,
    items: items.map((i) => ({ name: i.name, quantity: i.quantity, unitPrice: i.unitPrice })),
  });
}
