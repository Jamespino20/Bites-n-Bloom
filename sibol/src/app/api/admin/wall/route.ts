import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { isStaff } from "@/lib/admin";

// GET /api/admin/wall?status=PENDING — moderation queue.
// PATCH /api/admin/wall { id, status: APPROVED|REJECTED, reason? }
export async function GET(req: Request) {
  if (!(await isStaff())) {
    return NextResponse.json({ error: "Staff only." }, { status: 401 });
  }
  const raw = new URL(req.url).searchParams.get("status") ?? "PENDING";
  const status = raw === "APPROVED" || raw === "REJECTED" ? raw : ("PENDING" as const);
  const notes = await db.orm.public.WallNote.where({ status })
    .orderBy((n) => n.createdAt.desc())
    .limit(100)
    .all();
  return NextResponse.json({ notes });
}

export async function PATCH(req: Request) {
  if (!(await isStaff())) {
    return NextResponse.json({ error: "Staff only." }, { status: 401 });
  }
  let body: { id?: string; status?: string; reason?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }
  if (body.status !== "APPROVED" && body.status !== "REJECTED") {
    return NextResponse.json({ error: "Bad status." }, { status: 400 });
  }
  const note = await db.orm.public.WallNote.first({ id: body.id ?? "" });
  if (!note) return NextResponse.json({ error: "Not found." }, { status: 404 });
  await db.orm.public.WallNote.where({ id: note.id }).update({
    status: body.status,
    reason: body.status === "REJECTED" ? (body.reason?.slice(0, 140) ?? null) : null,
  });
  return NextResponse.json({ ok: true });
}
