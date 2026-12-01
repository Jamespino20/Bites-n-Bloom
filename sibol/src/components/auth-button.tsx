"use client";

import { signIn, signOut, useSession } from "next-auth/react";

export function AuthButton() {
  const { data, status } = useSession();
  const out = async () => {
    // Header sign-out clears both Google and the staff passcode cookie,
    // so a signed-out staffer never keeps console access.
    await fetch("/api/admin/login", { method: "DELETE" }).catch(() => {});
    signOut({ callbackUrl: "/" });
  };
  if (status === "authenticated") {
    return (
      <span className="flex items-center gap-2 text-sm">
        <span className="opacity-80">{data.user?.email}</span>
        <button onClick={out} className="underline">
          Sign out
        </button>
      </span>
    );
  }
  return (
    <span className="flex items-center gap-2 text-sm">
      <button onClick={() => signIn("google")} className="underline">
        Sign in with Google
      </button>
    </span>
  );
}
