"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useCart } from "@/components/cart-provider";
import { AuthButton } from "@/components/auth-button";

const LINKS = [
  { href: "/menu", label: "Menu" },
  { href: "/track", label: "Track" },
  { href: "/wall", label: "Freedom Wall" },
  { href: "/checkout", label: "Cart" },
];

// Company roles see staff modules; everyone else sees customer modules.
export function SiteNav() {
  const [open, setOpen] = useState(false);
  const [cookieStaff, setCookieStaff] = useState(false);
  const { data } = useSession();
  const { count } = useCart();
  const role = (data?.user as { role?: string } | undefined)?.role;
  const roleStaff = role === "STAFF" || role === "FLORIST" || role === "ADMIN";
  useEffect(() => {
    const check = () =>
      fetch("/api/admin/login")
        .then(async (r) => setCookieStaff((await r.json()).staff === true))
        .catch(() => {});
    check();
    // Passcode login happens in-page (no reload), so re-check when the
    // tab regains focus — staff see their modules immediately.
    window.addEventListener("focus", check);
    return () => window.removeEventListener("focus", check);
  }, []);
  const staff = roleStaff || cookieStaff;
  const links = staff ? [...LINKS, { href: "/admin", label: "Dashboard" }] : LINKS;
  return (
    <>
      <nav className="ml-auto hidden md:flex gap-4 text-sm items-center" aria-label="Primary">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="hover:underline">
            {l.label}
            {l.href === "/checkout" && count > 0 && (
              <span
                aria-label={`${count} items in cart`}
                className="tnum ml-1 rounded-full bg-sibol-gold px-1.5 py-0.5 text-xs font-bold text-sibol-deep"
              >
                {count}
              </span>
            )}
          </Link>
        ))}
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
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-2 py-2.5 hover:bg-white/10"
              >
                {l.label}
                {l.href === "/checkout" && count > 0 && (
                  <span className="tnum ml-2 rounded-full bg-sibol-gold px-1.5 py-0.5 text-xs font-bold text-sibol-deep">
                    {count}
                  </span>
                )}
              </Link>
            ))}
            <span onClick={() => setOpen(false)} className="px-2 py-2.5 border-t border-white/10">
              <AuthButton />
            </span>
          </div>
        )}
      </div>
    </>
  );
}
