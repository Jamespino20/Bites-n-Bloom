import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { isStaff } from "@/lib/admin";

const FLOW = ["PENDING", "CONFIRMED", "PREPARING", "READY", "CLAIMED", "CANCELLED"] as const;
type Status = (typeof FLOW)[number];

// PATCH /api/admin/orders/[id] { status } — advance (or cancel) an order.
// Writes an OrderEvent audit row on every transition.
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await isStaff())) {
    return NextResponse.json({ error: "Staff only." }, { status: 401 });
  }
  const { id } = await params;
  let body: { status?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }
  const to = body.status as Status;
  if (to !== "CANCELLED" && !FLOW.includes(to)) {
    return NextResponse.json({ error: "Bad status." }, { status: 400 });
  }
  const order = await db.orm.public.Order.first({ id });
  if (!order) return NextResponse.json({ error: "Not found." }, { status: 404 });
  if (order.status === "CLAIMED" || order.status === "CANCELLED") {
    return NextResponse.json({ error: "Order is closed." }, { status: 409 });
  }
  if (to === "CLAIMED") {
    return NextResponse.json(
      { error: "Use the claim endpoint — it verifies single-claim." },
      { status: 400 },
    );
  }
  await db.orm.public.Order.where({ id }).update({ status: to });
  await db.orm.public.OrderEvent.create({
    orderId: id,
    from: order.status,
    to,
    actor: "staff",
  });
  return NextResponse.json({ ok: true, status: to });
}
