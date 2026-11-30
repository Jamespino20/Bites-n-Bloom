import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { hasStaffCookie, isStaff, sessionRole, sessionUserId } from "@/lib/admin";

const ROLES = ["CUSTOMER", "STAFF", "FLORIST", "ADMIN"] as const;

async function isAdmin(): Promise<boolean> {
  if (await hasStaffCookie()) return true; // shared passcode = full trust
  return (await sessionRole()) === "ADMIN";
}

// GET /api/admin/users — staff roster (id, email, name, role). Admins only.
export async function GET() {
  if (!(await isStaff())) {
    return NextResponse.json({ error: "Staff only." }, { status: 401 });
  }
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Admins only." }, { status: 403 });
  }
  const users = await db.orm.public.User.orderBy((u) => u.createdAt.desc())
    .limit(200)
    .all();
  return NextResponse.json({
    users: (users as { id: string; email: string; name: string | null; role: string }[]).map(
      (u) => ({ id: u.id, email: u.email, name: u.name, role: u.role }),
    ),
  });
}

// PATCH /api/admin/users { id, role } — change a member's role. Admins only.
// Refuses to strip your own ADMIN so the team can't lock itself out.
export async function PATCH(req: Request) {
  if (!(await isStaff())) {
    return NextResponse.json({ error: "Staff only." }, { status: 401 });
  }
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Admins only." }, { status: 403 });
  }
  let body: { id?: string; role?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }
  if (!body.id || !(ROLES as readonly string[]).includes(body.role ?? "")) {
    return NextResponse.json({ error: "Need id + valid role." }, { status: 400 });
  }
  const me = await sessionUserId();
  if (body.id === me && body.role !== "ADMIN") {
    const mine = await db.orm.public.User.where({ id: me as string }).first();
    if (mine && (mine as { role: string }).role === "ADMIN") {
      return NextResponse.json({ error: "Can't remove your own ADMIN." }, { status: 400 });
    }
  }
  await db.orm.public.User.where({ id: body.id }).update({ role: body.role as "STAFF" });
  return NextResponse.json({ ok: true });
}
