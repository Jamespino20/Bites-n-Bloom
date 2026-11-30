import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { isStaff } from "@/lib/admin";

// GET /api/admin/activity — recent order events for the dashboard feed.
export async function GET() {
  if (!(await isStaff())) {
    return NextResponse.json({ error: "Staff only." }, { status: 401 });
  }
  const events = await db.orm.public.OrderEvent.orderBy((o) => o.createdAt.desc())
    .limit(20)
    .all();
  const out = [];
  for (const e of events as {
    id: string;
    orderId: string;
    from: string | null;
    to: string;
    actor: string | null;
    createdAt: unknown;
  }[]) {
    const order = await db.orm.public.Order.where({ id: e.orderId }).first();
    out.push({
      id: e.id,
      claimCode: (order as { claimCode?: string } | null)?.claimCode ?? "—",
      from: e.from,
      to: e.to,
      actor: e.actor,
      createdAt: e.createdAt,
    });
  }
  return NextResponse.json({ events: out });
}
