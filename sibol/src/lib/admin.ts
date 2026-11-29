import { cookies } from "next/headers";

const COOKIE = "sibol_staff";

export async function isStaff(): Promise<boolean> {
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
