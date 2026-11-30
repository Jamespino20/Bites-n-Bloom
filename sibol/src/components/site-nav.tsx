"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { AuthButton } from "@/components/auth-button";
import { StaffLink } from "@/components/staff-link";

const LINKS = [
  { href: "/menu", label: "Menu" },
  { href: "/track", label: "Track" },
  { href: "/wall", label: "Freedom Wall" },
  { href: "/checkout", label: "Cart" },
];

// Company roles see staff modules; everyone else sees customer modules.
export function SiteNav() {
  const [open, setOpen] = useState(false);
  const { data } = useSession();
  const role = (data?.user as { role?: string } | undefined)?.role;
  const staff = role === "STAFF" || role === "FLORIST" || role === "ADMIN";
  const links = staff ? [{ href: "/admin", label: "Dashboard" }] : LINKS;
  return (
    <>
      <nav className="ml-auto hidden md:flex gap-4 text-sm items-center">
        {links.map((l) => (
          <a key={l.href} href={l.href} className="hover:underline">
            {l.label}
          </a>
        ))}
        <StaffLink />
        <AuthButton />
      </nav>
      <div className="ml-auto md:hidden">
        <button
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label="Menu"
          className="rounded-lg border border-sibol-cream/40 px-3 py-1.5 text-lg leading-none"
        >
          {open ? "✕" : "☰"}
        </button>
        {open && (
          <div className="absolute inset-x-0 top-full bg-sibol-green border-t border-white/10 px-4 py-3 flex flex-col gap-1 text-base shadow-xl">
            {links.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-2 py-2.5 hover:bg-white/10"
              >
                {l.label}
              </a>
            ))}
            <span onClick={() => setOpen(false)} className="px-2 py-2.5">
              <StaffLink />
            </span>
            <span onClick={() => setOpen(false)} className="px-2 py-2.5 border-t border-white/10">
              <AuthButton />
            </span>
          </div>
        )}
      </div>
    </>
  );
}
