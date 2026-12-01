import { NextResponse } from "next/server";
import { isStaff, setStaffCookie, clearStaffCookie, staffCode, hasStaffCookie, sessionRole } from "@/lib/admin";

// POST /api/admin/login { code } — staff passcode (env STAFF_CODE).
// Upgrade path: Auth.js with staff role; same cookie contract.
export async function POST(req: Request) {
  const expected = staffCode();
  if (!expected) {
    return NextResponse.json({ error: "Staff login not configured." }, { status: 503 });
  }
  let body: { code?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }
  if (body.code !== expected) {
    await new Promise((r) => setTimeout(r, 800)); // slow brute force
    return NextResponse.json({ error: "Wrong code." }, { status: 401 });
  }
  await setStaffCookie();
  return NextResponse.json({ ok: true });
}

// DELETE /api/admin/login — sign out.
export async function DELETE() {
  await clearStaffCookie();
  return NextResponse.json({ ok: true });
}

// GET /api/admin/login — session check (also reports cookie state so the
// console can scope tabs for passcode-only staff).
export async function GET() {
  return NextResponse.json({
    staff: await isStaff(),
    role: await sessionRole(),
    cookie: await hasStaffCookie(),
  });
}
