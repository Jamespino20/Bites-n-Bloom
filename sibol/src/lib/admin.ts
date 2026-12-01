import { cookies } from "next/headers";
import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";

const COOKIE = "sibol_staff";
const STAFF_ROLES = new Set(["STAFF", "FLORIST", "ADMIN"]);

export async function sessionRole(): Promise<string | null> {
  try {
    const session = await getServerSession(authOptions);
    const role = (session?.user as { role?: string } | undefined)?.role;
    return role ?? null;
  } catch {
    return null;
  }
}

export async function sessionUserId(): Promise<string | null> {
  try {
    const session = await getServerSession(authOptions);
    const id = (session?.user as { id?: string } | undefined)?.id;
    return id ?? null;
  } catch {
    return null;
  }
}

export async function isStaff(): Promise<boolean> {
  if (await hasStaffCookie()) return true;
  const role = await sessionRole();
  return role !== null && STAFF_ROLES.has(role);
}

// Admin means a Google-signed ADMIN role — never the shared passcode.
// First admin is bootstrapped via scripts/promote.ts, then manages Team.
export async function isAdmin(): Promise<boolean> {
  return (await sessionRole()) === "ADMIN";
}

export async function hasStaffCookie(): Promise<boolean> {
  const jar = await cookies();
  return jar.get(COOKIE)?.value === "1";
}

export async function setStaffCookie(): Promise<void> {
  const jar = await cookies();
  jar.set(COOKIE, "1", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
}

export async function clearStaffCookie(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export function staffCode(): string | null {
  return process.env.STAFF_CODE ?? null;
}
