"use client";

import { useCallback, useEffect, useState } from "react";
import { signIn, signOut, useSession } from "next-auth/react";
import { peso } from "@/components/cart-provider";

type Order = {
  id: string;
  claimCode: string;
  guestName: string | null;
  status: string;
  total: number;
  items: { name: string; quantity: number }[];
};
type Note = { id: string; body: string; color: string | null };

const TABS = [
  { id: "Dashboard", icon: "🏠", hint: "Overview & activity", roles: ["ADMIN", "STAFF", "FLORIST"] },
  { id: "Queue", icon: "🧾", hint: "Live order queue", roles: ["ADMIN", "STAFF", "FLORIST"] },
  { id: "Claim", icon: "🌸", hint: "Verify pickup codes", roles: ["ADMIN", "STAFF"] },
  { id: "Menu", icon: "🍵", hint: "Availability toggles", roles: ["ADMIN", "FLORIST"] },
  { id: "Wall", icon: "📌", hint: "Moderate notes", roles: ["ADMIN", "STAFF", "FLORIST"] },
  { id: "Team", icon: "👥", hint: "Members & roles", roles: ["ADMIN"] },
  { id: "Reports", icon: "📊", hint: "Sales snapshot", roles: ["ADMIN"] },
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
  const [code, setCode] = useState("");
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("Dashboard");
  const [loginError, setLoginError] = useState("");
  const { data: session } = useSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  const name = session?.user?.name ?? session?.user?.email ?? "Staff";

  useEffect(() => {
    fetch("/api/admin/login").then(async (r) => setAuthed((await r.json()).staff));
  }, []);
  const login = async () => {
    setLoginError("");
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    setAuthed(res.ok);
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
            <p className="mt-1 text-sm opacity-60">Sign in to run the cafe floor</p>
          </div>
          <button
            onClick={() => signIn("google", { callbackUrl: "/admin" })}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sibol-green px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90"
          >
            Sign in with Google
          </button>
          <div className="my-4 flex items-center gap-3 text-xs opacity-50">
            <div className="h-px flex-1 bg-black/15" />
            <span>or staff passcode</span>
            <div className="h-px flex-1 bg-black/15" />
          </div>
          <input
            type="password"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && login()}
            placeholder="Staff code"
            className="w-full rounded-xl border border-sibol-sand bg-white p-3 mb-3 text-sm outline-none focus:border-sibol-green"
          />
          {loginError && (
            <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600 mb-3">
              {loginError}
            </div>
          )}
          <button onClick={login} className="w-full rounded-xl border border-sibol-green text-sibol-green font-bold py-2.5 text-sm hover:bg-sibol-green hover:text-white">
            Open dashboard
          </button>
          <a href="/home" className="mt-6 block text-center text-sm opacity-60 hover:opacity-100 hover:underline">
            ← Back to site
          </a>
        </div>
      </div>
    );
  }
  const out = async () => {
    await fetch("/api/admin/login", { method: "DELETE" }).catch(() => {});
    signOut({ callbackUrl: "/" });
  };
  // Role consoles: cookie passcode = full trust (all tabs); Google roles
  // see only their modules, SLU-style.
  const visible = TABS.filter(
    (t) => !role || (t.roles as readonly string[]).includes(role),
  );
  return (
    <div className="md:flex md:items-stretch md:min-h-[70vh] md:-m-0">
      <aside className="md:w-60 md:shrink-0 rounded-2xl bg-sibol-green text-sibol-cream p-3 md:p-5 md:flex md:flex-col mb-4 md:mb-0">
        <div className="hidden md:block px-2 pb-4">
          <p className="font-display text-2xl font-bold">Sibol</p>
          <p className="text-xs uppercase tracking-[0.2em] opacity-70">Staff Panel</p>
        </div>
        <nav className="flex md:flex-col gap-1 overflow-x-auto">
          {visible.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              aria-pressed={t.id === tab}
              title={t.hint}
              className={`flex items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm text-left transition ${
                t.id === tab ? "bg-sibol-cream text-sibol-green font-bold" : "hover:bg-white/10"
              }`}
            >
              <span aria-hidden>{t.icon}</span>
              <span>{t.id}</span>
            </button>
          ))}
        </nav>
        <a href="/home" className="hidden md:block mt-auto px-2 pt-4 text-xs opacity-70 hover:opacity-100 hover:underline">
          ← Back to site
        </a>
      </aside>
      <section className="flex-1 min-w-0 md:pl-2">
        <div className="flex items-center gap-3 mb-5">
          <div className="ml-auto flex items-center gap-3 text-sm">
            {role && (
              <span className="rounded-full bg-sibol-pink/25 text-sibol-green px-3 py-1 text-xs font-bold">
                {role}
              </span>
            )}
            <span className="font-bold hidden sm:inline">{name}</span>
            <button onClick={out} className="hover:underline opacity-70">
              Sign out
            </button>
          </div>
        </div>
        <h1 className="font-display text-3xl mb-1">{tab}</h1>
        <p className="text-sm opacity-60 mb-4">
          {tab === "Dashboard" ? "Welcome back. Here's the floor at a glance." : TABS.find((t) => t.id === tab)?.hint}
        </p>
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
  const { data: rep } = useRefresh<{
    orders: number;
    revenue: number;
    byStatus: Record<string, number>;
    top: { name: string; qty: number; gross: number }[];
  }>("/api/admin/reports");
  const { data: wall } = useRefresh<{ notes: { id: string }[] }>("/api/admin/wall?status=PENDING");
  const { data: act } = useRefresh<{
    events: { id: string; claimCode: string; from: string | null; to: string; actor: string | null; createdAt: string }[];
  }>("/api/admin/activity");
  const cards = [
    { icon: "🧾", n: rep?.orders ?? "…", label: "Live orders", tab: "Queue" as const },
    { icon: "💰", n: rep ? peso(rep.revenue) : "…", label: "Revenue", tab: "Reports" as const },
    { icon: "🌸", n: rep?.byStatus?.PENDING ?? wall?.notes.length ?? "…", label: "Pending claims", tab: "Claim" as const },
    { icon: "📌", n: wall?.notes.length ?? "…", label: "Wall queue", tab: "Wall" as const },
  ];
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <button
            key={c.label}
            onClick={() => go(c.tab)}
            className="rounded-2xl border border-sibol-sand bg-white p-4 text-left hover:shadow-md transition"
          >
            <div className="flex items-start justify-between">
              <span className="rounded-lg bg-sibol-sand/50 px-2 py-1 text-lg" aria-hidden>
                {c.icon}
              </span>
              <span aria-hidden>→</span>
            </div>
            <div className="font-display text-3xl mt-2">{c.n}</div>
            <div className="text-sm opacity-70">{c.label}</div>
          </button>
        ))}
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="rounded-2xl border border-sibol-sand bg-white p-4">
          <p className="text-xs font-bold uppercase tracking-[0.15em] opacity-60 mb-3">⚡ Quick actions</p>
          <div className="space-y-1">
            {[
              { label: "Verify a pickup code", tab: "Claim" as const },
              { label: "Moderate the wall", tab: "Wall" as const },
              { label: "Toggle menu items", tab: "Menu" as const },
            ].map((a) => (
              <button key={a.label} onClick={() => go(a.tab)} className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-sm font-bold hover:bg-sibol-cream/60 text-left">
                <span aria-hidden>+</span> {a.label}
              </button>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-sibol-sand bg-white p-4">
          <p className="text-xs font-bold uppercase tracking-[0.15em] opacity-60 mb-3">🕘 Recent activity</p>
          <div className="divide-y divide-sibol-sand/60">
            {(act?.events ?? []).slice(0, 8).map((e) => (
              <div key={e.id} className="flex items-baseline gap-2 py-2 text-sm">
                <span className="font-bold">
                  {e.from ? `${e.from} → ${e.to}` : e.to}
                </span>
                <span className="opacity-60">{e.claimCode}</span>
                <span className="ml-auto text-xs opacity-50 whitespace-nowrap">{ago(e.createdAt)}</span>
              </div>
            ))}
            {!act && <p className="text-sm opacity-60">Loading…</p>}
            {act && !act.events.length && <p className="text-sm opacity-60">Nothing yet today.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

function useRefresh<T>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const load = useCallback(async () => {
    const res = await fetch(url);
    if (res.ok) setData(await res.json());
  }, [url]);
  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [load]);
  return { data, load };
}

function Queue() {
  const { data, load } = useRefresh<{ orders: Order[] }>("/api/admin/orders");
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
    <div className="grid gap-2">
      {(data?.orders ?? []).map((o) => (
        <div key={o.id} className="rounded-xl bg-white border border-sibol-sand p-3 text-sm">
          <div className="flex justify-between">
            <b>
              {o.claimCode} · {o.guestName ?? "—"}
            </b>
            <span className="font-bold text-sibol-green">{o.status}</span>
          </div>
          <div className="opacity-70">
            {o.items.map((i) => `${i.quantity}× ${i.name}`).join("; ")} · {peso(o.total)}
          </div>
          <div className="flex gap-2 mt-2">
            {NEXT[o.status] && NEXT[o.status] !== "CLAIMED" && (
              <button onClick={() => advance(o.id, NEXT[o.status])} className="rounded-full bg-sibol-green text-white text-xs px-3 py-1.5">
                → {NEXT[o.status]}
              </button>
            )}
            {o.status !== "CLAIMED" && o.status !== "CANCELLED" && (
              <button onClick={() => advance(o.id, "CANCELLED")} className="rounded-full border text-xs px-3 py-1.5">
                Cancel
              </button>
            )}
          </div>
        </div>
      ))}
      {!data && <p>Loading…</p>}
    </div>
  );
}

function Claim() {
  const [code, setCode] = useState("");
  const [out, setOut] = useState("");
  const submit = async () => {
    const res = await fetch("/api/admin/claim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    const d = await res.json();
    setOut(res.ok ? `✓ ${d.claimCode} claimed — ${d.guestName} · ${peso(d.total)}` : `✘ ${d.error}`);
  };
  return (
    <div className="max-w-sm">
      <input
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase())}
        placeholder="SB-XXXX"
        className="w-full rounded-xl border border-sibol-sand bg-white p-3 mb-3 uppercase"
      />
      <button onClick={submit} className="w-full rounded-xl bg-sibol-green text-white font-bold py-3">
        Verify & claim 🌸
      </button>
      {out && <p className="mt-3 text-sm">{out}</p>}
    </div>
  );
}

function MenuCtl() {
  const [cats, setCats] = useState<{ products: { id: string; name: string; basePrice: number; available: boolean }[] }[]>([]);
  useEffect(() => {
    fetch("/api/menu")
      .then((r) => r.json())
      .then((d) => setCats(d.categories));
  }, []);
  const flip = async (id: string, available: boolean) => {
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
  };
  return (
    <div className="grid gap-2">
      {cats.flatMap((c) =>
        c.products.map((p) => (
          <div key={p.id} className="rounded-xl bg-white border border-sibol-sand p-3 text-sm flex justify-between items-center">
            <span className={p.available ? "" : "line-through opacity-50"}>
              {p.name} · {peso(p.basePrice)}
            </span>
            <button
              onClick={() => flip(p.id, p.available)}
              className={`rounded-full text-xs px-3 py-1.5 ${p.available ? "border" : "bg-sibol-green text-white"}`}
            >
              {p.available ? "Hide" : "Show"}
            </button>
          </div>
        )),
      )}
    </div>
  );
}

function WallMod() {
  const { data, load } = useRefresh<{ notes: Note[] }>("/api/admin/wall?status=PENDING");
  const decide = async (id: string, status: string) => {
    await fetch("/api/admin/wall", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    load();
  };
  return (
    <div className="grid gap-2">
      {(data?.notes ?? []).map((n) => (
        <div key={n.id} className="rounded-xl bg-white border border-sibol-sand p-3 text-sm">
          📌 {n.body}
          <div className="flex gap-2 mt-2">
            <button onClick={() => decide(n.id, "APPROVED")} className="rounded-full bg-sibol-green text-white text-xs px-3 py-1.5">
              Approve
            </button>
            <button onClick={() => decide(n.id, "REJECTED")} className="rounded-full border text-xs px-3 py-1.5">
              Reject
            </button>
          </div>
        </div>
      ))}
      {data && !data.notes.length && <p className="text-sm opacity-70">Queue empty. 🌱</p>}
    </div>
  );
}

const MEMBER_ROLES = ["CUSTOMER", "STAFF", "FLORIST", "ADMIN"] as const;

function Team() {
  const [users, setUsers] = useState<{ id: string; email: string; name: string | null; role: string }[]>([]);
  const [msg, setMsg] = useState("");
  const load = useCallback(async () => {
    const res = await fetch("/api/admin/users");
    if (res.ok) setUsers((await res.json()).users);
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
      <p className="text-sm opacity-70">
        Anyone who signs in with Google appears here. Give staff roles to unlock the dashboard for them — no passcode needed once they have one.
      </p>
      {users.map((u) => (
        <div key={u.id} className="rounded-xl bg-white border border-sibol-sand p-3 text-sm flex flex-wrap items-center gap-2">
          <div className="min-w-0 flex-1">
            <div className="font-bold truncate">{u.email}</div>
            <div className="opacity-60 text-xs">{u.name ?? "—"}</div>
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
      {!users.length && <p>Loading…</p>}
      {msg && <p className="text-sm text-red-700">{msg}</p>}
    </div>
  );
}

function Reports() {  const { data } = useRefresh<{
    orders: number;
    revenue: number;
    byStatus: Record<string, number>;
    top: { name: string; qty: number; gross: number }[];
  }>("/api/admin/reports");
  if (!data) return <p>Loading…</p>;
  const order = ["PENDING", "CONFIRMED", "PREPARING", "READY", "CLAIMED", "CANCELLED"].filter(
    (s) => data.byStatus[s],
  );
  return (
    <div className="space-y-3 text-sm">
      <div className="rounded-xl bg-white border border-sibol-sand p-4">
        <div className="font-display text-2xl">{peso(data.revenue)}</div>
        <div className="opacity-70">{data.orders} live orders</div>
        <div className="flex flex-wrap gap-1.5 mt-2">
          {order.map((s) => (
            <span key={s} className="rounded-full bg-sibol-sand/60 px-2.5 py-1 text-xs font-bold">
              {s} · {data.byStatus[s]}
            </span>
          ))}
        </div>
      </div>
      <div className="rounded-xl bg-white border border-sibol-sand p-4">
        <div className="font-bold mb-1">Top sellers</div>
        {data.top.map((t) => (
          <div key={t.name} className="flex justify-between">
            <span>{t.name} × {t.qty}</span>
            <span>{peso(t.gross)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
