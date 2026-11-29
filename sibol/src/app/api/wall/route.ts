import { NextResponse } from "next/server";
import { db } from "@/prisma/db";

// GET /api/wall — approved notes, newest first.
export async function GET() {
  const notes = await db.orm.public.WallNote.where({ status: "APPROVED" })
    .orderBy((n) => n.createdAt.desc())
    .limit(50)
    .all();
  return NextResponse.json({
    notes: notes.map((n) => ({
      id: n.id,
      body: n.body,
      color: n.color,
      pseudonym: n.pseudonym,
      createdAt: n.createdAt,
    })),
  });
}

// POST /api/wall — anonymous submit. Always lands PENDING for staff review.
export async function POST(req: Request) {
  let body: { body?: string; color?: string; pseudonym?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }
  const text = (body.body ?? "").trim().slice(0, 140);
  if (text.length < 2) {
    return NextResponse.json({ error: "Write a little more." }, { status: 400 });
  }
  const note = await db.orm.public.WallNote.create({
    body: text,
    color: body.color?.slice(0, 16) ?? null,
    pseudonym: body.pseudonym?.trim().slice(0, 30) || null,
    status: "PENDING",
  });
  return NextResponse.json({ id: note.id, status: note.status }, { status: 201 });
}
