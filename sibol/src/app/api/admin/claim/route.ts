import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { isStaff } from "@/lib/admin";

// POST /api/admin/claim { code } — the ONLY path to CLAIMED.
// Verifies: code exists, not already claimed/cancelled. Writes audit event.
// Single-claim enforced: a CLAIMED order can never transition again.
export async function POST(req: Request) {
  if (!(await isStaff())) {
    return NextResponse.json({ error: "Staff only." }, { status: 401 });
  }
  let body: { code?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }
  const code = (body.code ?? "").trim().toUpperCase();
  if (!code) return NextResponse.json({ error: "Enter a code." }, { status: 400 });
  const order = await db.orm.public.Order.where({ claimCode: code }).first();
  if (!order) {
    return NextResponse.json({ error: "No order with that code.", ok: false }, { status: 404 });
  }
  if (order.status === "CLAIMED") {
    return NextResponse.json(
      { error: "Already claimed — duplicate rejected.", ok: false, claimCode: order.claimCode },
      { status: 409 },
    );
  }
  if (order.status === "CANCELLED") {
    return NextResponse.json({ error: "Order was cancelled.", ok: false }, { status: 409 });
  }
  const items = await db.orm.public.OrderItem.where({ orderId: order.id }).all();
  await db.orm.public.Order.where({ id: order.id }).update({ status: "CLAIMED" });
  await db.orm.public.OrderEvent.create({
    orderId: order.id,
    from: order.status,
    to: "CLAIMED",
    actor: "staff",
  });
  return NextResponse.json({
    ok: true,
    claimCode: order.claimCode,
    guestName: order.guestName,
    total: order.total,
    items: items.map((i) => ({ name: i.name, quantity: i.quantity })),
  });
}
