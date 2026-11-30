"use client";

import { useSession } from "next-auth/react";

const STAFF = new Set(["STAFF", "FLORIST", "ADMIN"]);

// Shows the Dashboard link only to signed-in staff. Rendered inside the header.
export function StaffLink() {
  const { data, status } = useSession();
  const role = (data?.user as { role?: string } | undefined)?.role;
  if (status !== "authenticated" || !role || !STAFF.has(role)) return null;
  return (
    <a href="/admin" className="hover:underline font-bold">
      Dashboard
    </a>
  );
}
