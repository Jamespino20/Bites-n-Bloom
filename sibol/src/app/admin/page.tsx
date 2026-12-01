"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { signIn, signOut, useSession } from "next-auth/react";
import { peso } from "@/components/cart-provider";
import { StickyNote, tiltFor } from "@/components/sticky-note";

type Order = {
  id: string;
  claimCode: string;
  guestName: string | null;
  status: string;
  total: number;
  items: { name: string; quantity: number }[];
};
type Note = { id: string; body: string; color: string | null; pseudonym: string | null };

const TABS = [
  { id: "Dashboard", icon: "✦", hint: "Overview & activity", roles: ["ADMIN", "STAFF", "FLORIST"] },
  { id: "Queue", icon: "▤", hint: "Live order queue", roles: ["ADMIN", "STAFF", "FLORIST"] },
  { id: "Claim", icon: "✓", hint: "Verify pickup codes", roles: ["ADMIN", "STAFF"] },
  { id: "Menu", icon: "❋", hint: "Availability toggles", roles: ["ADMIN", "FLORIST"] },
  { id: "Wall", icon: "♡", hint: "Moderate notes", roles: ["ADMIN", "STAFF", "FLORIST"] },
  { id: "Team", icon: "♧", hint: "Members & roles", roles: ["ADMIN"] },
  { id: "Reports", icon: "▥", hint: "Sales snapshot", roles: ["ADMIN"] },
] as const;

function ago(iso: string | unknown) {
  const ms = Date.now() - new Date(iso as string).getTime();
  const m = Math.max(0, Math.floor(ms / 60000));
  if (m < 1) return "Just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export default function AdminPage() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [cookieOnly, setCookieOnly] = useState(false);
  const [code, setCode] = useState("");
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("Dashboard");
  const [loginError, setLoginError] = useState("");
  const { data: session, status } = useSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  const name = session?.user?.name ?? session?.user?.email ?? "Staff";

  useEffect(() => {
    fetch("/api/admin/login").then(async (r) => {
      const d = await r.json();
      setAuthed(d.staff === true);
      setCookieOnly(d.staff === true && !d.role);
    });
  }, []);
  const login = async () => {
    setLoginError("");
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    setAuthed(res.ok);
    // A fresh passcode login has no Google role — scope it immediately
    // instead of waiting for a reload to re-check.
    if (res.ok && !role) setCookieOnly(true);
    if (!res.ok) setLoginError("Wrong code — ask an admin for the staff passcode.");
  };
  if (authed === null) return <p>Checking…</p>;
  if (!authed) {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center overflow-hidden bg-sibol-green px-4">
        <div className="absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-black/20 blur-3xl" />
        <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-sibol-pink/30 blur-3xl" />
        <div className="relative w-full max-w-sm rounded-2xl border border-white/10 bg-white p-8 shadow-xl">
          <div className="mb-6 text-center">
            <span className="font-display text-2xl font-bold text-sibol-green">Sibol</span>
            <h1 className="mt-2 text-xl font-bold">Staff Sign In</h1>
            <p className="mt-1 text-sm opacity-80">Sign in to run the cafe floor</p>
          </div>
          <button
            onClick={() => signIn("google", { callbackUrl: "/admin" })}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sibol-green px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90"
          >
            Sign in with Google
          </button>
          <div className="my-4 flex items-center gap-3 text-xs opacity-80">
            <div className="h-px flex-1 bg-black/15" />
            <span>or staff passcode</span>
            <div className="h-px flex-1 bg-black/15" />
          </div>
          {role === "CUSTOMER" && session?.user?.email && (
            <p className="mb-3 rounded-lg bg-sibol-sand/60 px-3 py-2 text-xs">
              Signed in as {session.user.email} — ask an admin for a staff role to open this console.
            </p>
          )}
          <label htmlFor="staff-code" className="sr-only">Staff code</label>
          <input
            id="staff-code"
            type="password"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && login()}
            placeholder="Staff code"
            className="w-full rounded-xl border border-sibol-sand bg-white p-3 mb-3 text-sm outline-none focus:border-sibol-green"
          />
          {loginError && (
            <div role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 mb-3">
              {loginError}
            </div>
          )}
          <button onClick={login} className="w-full rounded-xl border border-sibol-green text-sibol-green font-bold py-2.5 text-sm hover:bg-sibol-green hover:text-white">
            Open dashboard
          </button>
          <Link href="/home" className="mt-6 block text-center text-sm opacity-80 hover:opacity-100 hover:underline">
            ← Back to site
          </Link>
        </div>
      </div>
    );
  }
  if (authed && status === "loading") return <p>Checking…</p>;
  const out = async () => {
    await fetch("/api/admin/login", { method: "DELETE" }).catch(() => {});
    signOut({ callbackUrl: "/" });
  };
  // Role consoles: passcode-only staff get the STAFF console (never ADMIN);
  // Google roles keep their own modules, SLU-style.
  const effectiveRole = role ?? (cookieOnly ? "STAFF" : undefined);
  const visible = TABS.filter(
    (t) => !effectiveRole || (t.roles as readonly string[]).includes(effectiveRole),
  );
  const activeTab = TABS.find((t) => t.id === tab);
  return (
    <div className="admin-console md:grid md:grid-cols-[17rem_minmax(0,1fr)] md:min-h-[calc(100dvh-4rem)]">
      <aside className="admin-sidebar sticky top-[3.75rem] z-30 p-4 text-sibol-cream md:top-16 md:flex md:h-[calc(100dvh-4rem)] md:flex-col md:overflow-y-auto md:p-6">
        <div className="mb-3 flex items-center gap-3 md:mb-8">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-sibol-gold/60 bg-sibol-gold font-display text-2xl font-bold text-sibol-deep">
            s
          </span>
          <div>
            <p className="font-display text-xl font-bold tracking-wide">Sibol</p>
            <p className="text-[0.65rem] uppercase tracking-[0.18em] text-sibol-cream/70">
              Coffee &amp; flowers
            </p>
          </div>
        </div>
        <p className="mb-2 hidden px-3 text-[0.65rem] font-bold uppercase tracking-[0.2em] text-sibol-cream/55 md:block">
          Cafe floor
        </p>
        <nav className="flex gap-1 overflow-x-auto pb-1 md:flex-col md:overflow-visible md:pb-0" aria-label="Staff sections">
          {visible.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              aria-pressed={t.id === tab}
              title={t.hint}
              className={`flex items-center gap-3 whitespace-nowrap rounded-xl px-3 py-2.5 text-left text-sm transition ${
                t.id === tab
                  ? "bg-sibol-cream font-bold text-sibol-green shadow-sm"
                  : "text-sibol-cream/80 hover:bg-white/10 hover:text-white"
              }`}
            >
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-white/10 font-display text-base" aria-hidden="true">
                {t.icon}
              </span>
              <span>{t.id}</span>
            </button>
          ))}
        </nav>
        <div className="mt-auto hidden border-t border-white/15 pt-5 md:block">
          <p className="px-2 text-xs text-sibol-cream/55">A little care in every cup.</p>
          <Link href="/home" className="mt-3 block rounded-xl px-3 py-2 text-sm text-sibol-cream/80 hover:bg-white/10 hover:text-white">
            ← Back to the cafe
          </Link>
        </div>
      </aside>
      <section className="min-w-0 px-4 py-5 sm:px-6 md:px-8 md:py-7">
        <div className="admin-topbar z-20 -mx-4 -mt-5 mb-6 flex items-center justify-between gap-4 border-b border-sibol-sand/80 px-4 py-3 sm:-mx-6 sm:px-6 md:sticky md:top-16 md:-mx-8 md:-mt-7 md:px-8 md:py-4">
          <div className="min-w-0">
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-sibol-terra">
              Sibol · Staff workspace
            </p>
            <h1 className="mt-0.5 truncate font-display text-2xl font-bold text-sibol-deep sm:text-3xl">
              {tab}
            </h1>
            <p className="mt-0.5 hidden text-sm text-sibol-green/75 sm:block">
              {tab === "Dashboard" ? "A warm overview of the cafe floor." : activeTab?.hint}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {role && (
              <span className="rounded-full border border-sibol-pink/40 bg-sibol-pink/20 px-3 py-1 text-[0.65rem] font-bold tracking-wide text-sibol-deep">
                {role}
              </span>
            )}
            <span className="hidden max-w-36 truncate text-sm font-semibold text-sibol-deep sm:inline">{name}</span>
            <button onClick={out} className="rounded-full border border-sibol-sand px-3 py-1.5 text-xs font-semibold text-sibol-green hover:bg-white sm:text-sm">
              Sign out
            </button>
          </div>
        </div>
        {tab === "Dashboard" && <Dashboard go={setTab} />}
        {tab === "Queue" && <Queue />}
        {tab === "Claim" && <Claim />}
        {tab === "Menu" && <MenuCtl />}
        {tab === "Wall" && <WallMod />}
        {tab === "Team" && <Team />}
        {tab === "Reports" && <Reports />}
      </section>
    </div>
  );
}

function Dashboard({ go }: { go: (t: (typeof TABS)[number]["id"]) => void }) {
  const { data: rep, failed: repFailed } = useRefresh<{
    orders: number;
    revenue: number;
    byStatus: Record<string, number>;
    top: { name: string; qty: number; gross: number }[];
  }>("/api/admin/reports");
  const { data: wall } = useRefresh<{ notes: { id: string }[] }>("/api/admin/wall?status=PENDING");
  const { data: act, failed: actFailed } = useRefresh<{
    events: { id: string; claimCode: string; from: string | null; to: string; actor: string | null; createdAt: string }[];
  }>("/api/admin/activity");
  const cards = [
    { sw: "bg-sibol-green", n: rep?.orders ?? 0, label: "Live orders", tab: "Queue" as const },
    { sw: "bg-sibol-gold", n: rep ? peso(rep.revenue) : peso(0), label: "Revenue", tab: "Reports" as const },
    { sw: "bg-sibol-pink", n: rep?.byStatus?.PENDING ?? wall?.notes.length ?? 0, label: "Pending claims", tab: "Claim" as const },
    { sw: "bg-sibol-leaf", n: wall?.notes.length ?? 0, label: "Wall queue", tab: "Wall" as const },
  ];
  return (
    <div className="space-y-4">
      <section className="admin-welcome relative overflow-hidden rounded-3xl p-5 text-sibol-cream sm:p-7">
        <div className="relative z-10 max-w-xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-sibol-gold">
            At the heart of Sibol
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold leading-tight sm:text-3xl">
            Good things grow here.
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-sibol-cream/80">
            Keep the orders flowing and every guest feeling welcome.
          </p>
        </div>
        <span className="pointer-events-none absolute -right-4 -top-12 font-display text-[11rem] leading-none text-white/[0.06]" aria-hidden="true">
          ❋
        </span>
      </section>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <button
            key={c.label}
            onClick={() => go(c.tab)}
            className="admin-panel group rounded-2xl p-4 text-left transition hover:-translate-y-0.5 hover:shadow-lg"
          >
            <div className="flex items-start justify-between">
              <span className={`grid h-10 w-10 place-items-center rounded-2xl ${c.sw} text-white shadow-sm`} aria-hidden="true">
                <span className="block h-3 w-3 rounded-full border-2 border-white/80" />
              </span>
              <span className="text-sm text-sibol-green/50 transition group-hover:translate-x-1 group-hover:text-sibol-green" aria-hidden="true">→</span>
            </div>
            {rep ? (
              <div className="tnum mt-3 font-display text-3xl font-bold text-sibol-deep">{c.n}</div>
            ) : (
              <div className="mt-3 h-9 w-24 rounded bg-sibol-sand/70 animate-pulse" aria-hidden />
            )}
            <div className="mt-1 text-sm text-sibol-green/75">{c.label}</div>
          </button>
        ))}
      </div>
      {repFailed && !rep && (
        <p className="text-sm text-red-700">Stats aren&apos;t loading — retrying…</p>
      )}
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="admin-panel rounded-2xl p-4 sm:p-5">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.15em] text-sibol-terra">A few quick things</p>
          <div className="space-y-1">
            {[
              { label: "Verify a pickup code", tab: "Claim" as const },
              { label: "Moderate the wall", tab: "Wall" as const },
              { label: "Toggle menu items", tab: "Menu" as const },
            ].map((a) => (
              <button key={a.label} onClick={() => go(a.tab)} className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left text-sm font-semibold text-sibol-deep hover:bg-sibol-cream">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-sibol-sand text-sibol-terra" aria-hidden="true">+</span>
                {a.label}
              </button>
            ))}
          </div>
        </div>
        <div className="admin-panel rounded-2xl p-4 sm:p-5">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.15em] text-sibol-terra">Fresh from the floor</p>
          <div className="divide-y divide-sibol-sand/60">
            {(act?.events ?? []).slice(0, 8).map((e) => (
              <div key={e.id} className="flex items-baseline gap-2 py-2 text-sm">
                <span className="font-bold">
                  {e.from ? `${e.from} → ${e.to}` : e.to}
                </span>
                <span className="opacity-80">{e.claimCode}</span>
                <span className="ml-auto text-xs opacity-80 whitespace-nowrap">{ago(e.createdAt)}</span>
              </div>
            ))}
            {!act && !actFailed && (
              <div className="space-y-2 py-1" aria-hidden>
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-5 rounded bg-sibol-sand/60 animate-pulse" />
                ))}
              </div>
            )}
            {actFailed && !act && <p className="text-sm opacity-80">Couldn&apos;t load activity — retrying…</p>}
            {act && !act.events.length && <p className="text-sm opacity-80">Nothing yet today.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

function useRefresh<T>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(async () => {
    try {
      const res = await fetch(url);
      if (res.ok) {
        setData(await res.json());
        setFailed(false);
      } else {
        setFailed(true);
      }
    } catch {
      setFailed(true);
    }
  }, [url]);
  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [load]);
  return { data, load, failed };
}

function Queue() {
  const { data, load, failed } = useRefresh<{ orders: Order[] }>("/api/admin/orders");
  const advance = async (id: string, status: string) => {
    await fetch(`/api/admin/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    load();
  };
  const NEXT: Record<string, string> = { PENDING: "CONFIRMED", CONFIRMED: "PREPARING", PREPARING: "READY", READY: "CLAIMED" };
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      <p className="text-xs text-sibol-green/75 sm:col-span-2 xl:col-span-3">READY orders are handed off in the Claim tab.</p>
      {(data?.orders ?? []).map((o) => (
        <div key={o.id} className="admin-panel rounded-2xl p-4 text-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="tnum font-bold tracking-wide text-sibol-deep">{o.claimCode}</p>
              <p className="mt-1 truncate text-xs text-sibol-green/70">{o.guestName ?? "Guest order"}</p>
            </div>
            <span className="rounded-full bg-sibol-sand/70 px-2.5 py-1 text-[0.65rem] font-bold tracking-wide text-sibol-green">{o.status}</span>
          </div>
          <div className="mt-4 border-t border-sibol-sand/80 pt-3 text-xs leading-relaxed text-sibol-green/75">
            {o.items.map((i) => `${i.quantity}× ${i.name}`).join("; ")}
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="tnum font-display text-lg font-bold text-sibol-deep">{peso(o.total)}</span>
            <div className="flex gap-2">
            {NEXT[o.status] && NEXT[o.status] !== "CLAIMED" && (
              <button onClick={() => advance(o.id, NEXT[o.status])} className="rounded-full bg-sibol-green px-3 py-1.5 text-xs font-bold text-white hover:bg-sibol-deep">
                → {NEXT[o.status]}
              </button>
            )}
            {o.status !== "CLAIMED" && o.status !== "CANCELLED" && (
              <button onClick={() => advance(o.id, "CANCELLED")} className="rounded-full border border-sibol-sand px-3 py-1.5 text-xs text-sibol-green hover:bg-sibol-sand/50">
                Cancel
              </button>
            )}
            </div>
          </div>
        </div>
      ))}
      {!data && !failed && <p className="text-sm text-sibol-green/70">Loading orders…</p>}
      {failed && !data && <p className="text-sm text-sibol-terra">Couldn&apos;t load the queue — retrying…</p>}
      {data && !data.orders.length && <p className="admin-panel rounded-2xl p-6 text-sm text-sibol-green/70 sm:col-span-2 xl:col-span-3">No live orders. New checkouts land here.</p>}
    </div>
  );
}

function Claim() {
  const [code, setCode] = useState("");
  const [out, setOut] = useState("");
  const [busy, setBusy] = useState(false);
  const { data: queue, load: reloadQueue } = useRefresh<{ orders: Order[] }>("/api/admin/orders");
  const ready = (queue?.orders ?? []).filter((o) => o.status === "READY");
  const submit = async (raw?: string) => {
    const value = (raw ?? code).trim().toUpperCase();
    if (busy || !value) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: value }),
      });
      const d = await res.json();
      setOut(res.ok ? `✓ ${d.claimCode} claimed — ${d.guestName} · ${peso(d.total)}` : `✘ ${d.error}`);
      if (res.ok) {
        setCode("");
        reloadQueue();
      }
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="admin-panel max-w-xl rounded-3xl p-5 sm:p-7">
      <div className="mb-5">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-sibol-terra">At the counter</p>
        <h2 className="mt-1 font-display text-2xl font-bold text-sibol-deep">Hand over an order</h2>
        <p className="mt-1 text-sm text-sibol-green/70">Enter the guest&apos;s pickup code to verify and complete the handoff.</p>
      </div>
      <label htmlFor="pickup-code" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-sibol-green">Pickup code</label>
      <input
        id="pickup-code"
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase())}
        onKeyDown={(e) => e.key === "Enter" && submit()}
        placeholder="SB-XXXX"
        aria-label="Pickup code"
        className="tnum w-full rounded-xl border border-sibol-sand bg-white p-3 mb-3 uppercase outline-none focus:border-sibol-green"
      />
      <button onClick={() => submit()} disabled={busy} className="w-full rounded-xl bg-sibol-green py-3 font-bold text-white shadow-sm hover:bg-sibol-deep disabled:opacity-80">
        {busy ? "Verifying…" : "Verify & claim"}
      </button>
      {out && <p role="status" className="mt-3 rounded-xl bg-sibol-cream px-3 py-2 text-sm text-sibol-deep">{out}</p>}
      {ready.length > 0 && (
        <div className="mt-4 space-y-2">
          <p className="text-sm font-bold">Ready for handoff</p>
          {ready.map((o) => (
            <div
              key={o.id}
              className="rounded-xl bg-white border border-sibol-sand p-3 text-sm flex items-center justify-between gap-2"
            >
              <span className="tnum font-bold">{o.claimCode}</span>
              <span className="opacity-80 truncate flex-1">{o.guestName ?? "—"}</span>
              <button
                onClick={() => submit(o.claimCode)}
                disabled={busy}
                className="rounded-full bg-sibol-green text-white text-xs font-bold px-4 py-1.5 disabled:opacity-50"
              >
                Claim
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function MenuCtl() {
  const [cats, setCats] = useState<{ products: { id: string; name: string; basePrice: number; available: boolean }[] }[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [flipping, setFlipping] = useState<string | null>(null);
  useEffect(() => {
    fetch("/api/menu")
      .then((r) => r.json())
      .then((d) => setCats(d.categories))
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);
  const flip = async (id: string, available: boolean) => {
    if (flipping) return;
    setFlipping(id);
    try {
      await fetch("/api/admin/menu", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: id, available: !available }),
      });
      setCats((cs) =>
        cs.map((c) => ({
          ...c,
          products: c.products.map((p) => (p.id === id ? { ...p, available: !available } : p)),
        })),
      );
    } finally {
      setFlipping(null);
    }
  };
  if (!loaded) {
    return (
      <div className="grid gap-2" aria-label="Loading menu controls" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-14 rounded-xl bg-white/60 border border-sibol-sand animate-pulse" />
        ))}
      </div>
    );
  }
  return (
    <div className="grid gap-2">
      {cats.flatMap((c) =>
        c.products.map((p) => (
          <div key={p.id} className="admin-panel flex items-center justify-between gap-3 rounded-2xl p-3 text-sm sm:p-4">
            <div className="min-w-0">
              <p className={`truncate font-semibold ${p.available ? "text-sibol-deep" : "text-sibol-green/60 line-through"}`}>
                {p.name}
              </p>
              <p className="tnum mt-0.5 text-xs text-sibol-green/65">{peso(p.basePrice)}</p>
            </div>
            <button
              onClick={() => flip(p.id, p.available)}
              disabled={flipping === p.id}
              aria-pressed={p.available}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition disabled:opacity-80 ${p.available ? "border border-sibol-sand bg-white text-sibol-green hover:bg-sibol-cream" : "bg-sibol-green text-white hover:bg-sibol-deep"}`}
            >
              {flipping === p.id ? "…" : p.available ? "Hide" : "Show"}
            </button>
          </div>
        )),
      )}
    </div>
  );
}

const WALL_FILTERS = ["PENDING", "APPROVED", "REJECTED"] as const;

function WallMod() {
  const [filter, setFilter] = useState<(typeof WALL_FILTERS)[number]>("PENDING");
  const [reason, setReason] = useState("");
  const { data, load, failed } = useRefresh<{ notes: Note[] }>(`/api/admin/wall?status=${filter}`);
  const decide = async (id: string, status: string) => {
    await fetch("/api/admin/wall", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        status,
        reason: status === "REJECTED" && reason.trim() ? reason.trim() : undefined,
      }),
    });
    if (status === "REJECTED") setReason("");
    load();
  };
  return (
    <div className="space-y-3">
      <div className="flex gap-2" aria-label="Moderation queue">
        {WALL_FILTERS.map((f) => (
          <button
            key={f}
            aria-pressed={f === filter}
            onClick={() => setFilter(f)}
            className={`rounded-full border px-4 py-1.5 text-xs font-bold transition ${
              f === filter ? "border-sibol-green bg-sibol-green text-white" : "border-sibol-sand bg-white text-sibol-green hover:bg-sibol-cream"
            }`}
          >
            {f.charAt(0) + f.slice(1).toLowerCase()}
          </button>
        ))}
      </div>
      {filter === "PENDING" && (
        <input
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={120}
          placeholder="Reject reason (optional, kept on record)"
          aria-label="Reject reason"
          className="w-full rounded-xl border border-sibol-sand bg-white p-3 text-sm outline-none focus:border-sibol-green"
        />
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {(data?.notes ?? []).map((n, i) => (
          <div key={n.id}>
            <StickyNote body={n.body} color={n.color} handle={n.pseudonym} tilt={tiltFor(n.id, i)} />
            {filter === "PENDING" && (
              <div className="flex gap-2 mt-2">
                <button onClick={() => decide(n.id, "APPROVED")} className="rounded-full bg-sibol-green text-white text-xs font-bold px-4 py-1.5">
                  Approve
                </button>
                <button onClick={() => decide(n.id, "REJECTED")} className="rounded-full border border-sibol-sand bg-white text-xs px-4 py-1.5">
                  Reject
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
      {!data && !failed && (
        <div className="grid gap-3 sm:grid-cols-2" aria-label="Loading notes" aria-hidden>
          {[0, 1].map((i) => (
            <div key={i} className="h-28 rounded-sm bg-sibol-sand/50 animate-pulse" />
          ))}
        </div>
      )}
      {failed && !data && <p className="text-sm text-sibol-terra">Couldn&apos;t load notes — retrying…</p>}
      {data && !data.notes.length && (
        <p className="admin-panel rounded-2xl p-5 text-sm text-sibol-green/70">
          {filter === "PENDING" ? "Queue empty — nothing waiting for review." : `No ${filter.toLowerCase()} notes.`}
        </p>
      )}
    </div>
  );
}

const MEMBER_ROLES = ["CUSTOMER", "STAFF", "FLORIST", "ADMIN"] as const;

function Team() {
  const [users, setUsers] = useState<{ id: string; email: string; name: string | null; role: string }[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [msg, setMsg] = useState("");
  const load = useCallback(async () => {
    const res = await fetch("/api/admin/users");
    if (res.ok) setUsers((await res.json()).users);
    setLoaded(true);
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  const setRole = async (id: string, role: string) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, role }),
    });
    if (res.ok) {
      setUsers((us) => us.map((u) => (u.id === id ? { ...u, role } : u)));
      setMsg("");
    } else {
      setMsg((await res.json()).error ?? "Couldn't update role.");
    }
  };
  return (
    <div className="grid gap-2">
      <p className="max-w-3xl text-sm leading-relaxed text-sibol-green/75">
        Anyone who signs in with Google appears here. Give staff roles to unlock the dashboard for them — no passcode needed once they have one.
      </p>
      {users.map((u) => (
        <div key={u.id} className="admin-panel flex flex-wrap items-center gap-3 rounded-2xl p-3 text-sm sm:p-4">
          <div className="min-w-0 flex-1">
            <div className="font-bold truncate">{u.email}</div>
            <div className="opacity-80 text-xs">{u.name ?? "—"}</div>
          </div>
          <select
            value={u.role}
            onChange={(e) => setRole(u.id, e.target.value)}
            className="rounded-full border border-sibol-sand bg-white px-3 py-1.5 text-xs font-bold"
            aria-label={`Role for ${u.email}`}
          >
            {MEMBER_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
      ))}
      {loaded && !users.length && <p className="admin-panel rounded-2xl p-5 text-sm text-sibol-green/70">No members yet — Google sign-ins appear here.</p>}
      {!loaded && <p>Loading…</p>}
      {msg && <p className="text-sm text-red-700" role="alert">{msg}</p>}
    </div>
  );
}

function Reports() {  const { data, failed } = useRefresh<{
    orders: number;
    revenue: number;
    byStatus: Record<string, number>;
    top: { name: string; qty: number; gross: number }[];
  }>("/api/admin/reports");
  if (!data) return <p>{failed ? "Couldn't load reports — retrying…" : "Loading…"}</p>;
  const order = ["PENDING", "CONFIRMED", "PREPARING", "READY", "CLAIMED", "CANCELLED"].filter(
    (s) => data.byStatus[s],
  );
  return (
    <div className="space-y-3 text-sm">
      <div className="admin-panel rounded-2xl p-5 sm:p-6">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-sibol-terra">Today at a glance</p>
        <div className="mt-2 font-display text-3xl font-bold text-sibol-deep">{peso(data.revenue)}</div>
        <div className="mt-1 text-sm text-sibol-green/70">{data.orders} live orders</div>
        <div className="flex flex-wrap gap-1.5 mt-2">
          {order.map((s) => (
            <span key={s} className="rounded-full bg-sibol-sand/60 px-2.5 py-1 text-xs font-bold">
              {s} · {data.byStatus[s]}
            </span>
          ))}
        </div>
      </div>
      <div className="admin-panel rounded-2xl p-5 sm:p-6">
        <div className="mb-3 font-display text-lg font-bold text-sibol-deep">Top sellers</div>
        {data.top.map((t) => (
          <div key={t.name} className="flex justify-between border-t border-sibol-sand/70 py-2">
            <span>{t.name} × {t.qty}</span>
            <span>{peso(t.gross)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
