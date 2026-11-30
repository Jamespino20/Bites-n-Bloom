"use client";

import { useCallback, useEffect, useState } from "react";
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
  { id: "Queue", icon: "🧾", hint: "Live order queue" },
  { id: "Claim", icon: "🌸", hint: "Verify pickup codes" },
  { id: "Menu", icon: "🍵", hint: "Availability toggles" },
  { id: "Wall", icon: "📌", hint: "Moderate notes" },
  { id: "Team", icon: "👥", hint: "Members & roles" },
  { id: "Reports", icon: "📊", hint: "Sales snapshot" },
] as const;

export default function AdminPage() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [code, setCode] = useState("");
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("Queue");

  useEffect(() => {
    fetch("/api/admin/login").then(async (r) => setAuthed((await r.json()).staff));
  }, []);
  const login = async () => {
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    setAuthed(res.ok);
    if (!res.ok) alert("Wrong code.");
  };
  if (authed === null) return <p>Checking…</p>;
  if (!authed) {
    return (
      <div className="max-w-sm">
        <h1 className="font-display text-3xl mb-4">Staff login</h1>
        <input
          type="password"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && login()}
          placeholder="Staff code"
          className="w-full rounded-xl border border-sibol-sand bg-white p-3 mb-3"
        />
        <button onClick={login} className="w-full rounded-xl bg-sibol-green text-white font-bold py-3">
          Open dashboard
        </button>
      </div>
    );
  }
  return (
    <div className="md:flex md:gap-6 md:items-start">
      <aside className="md:w-60 md:shrink-0 md:sticky md:top-4 mb-4 md:mb-0 rounded-2xl bg-sibol-green text-sibol-cream p-3 md:p-4">
        <p className="hidden md:block px-2 pt-1 pb-3 text-xs uppercase tracking-[0.2em] opacity-70">
          Staff dashboard
        </p>
        <nav className="flex md:flex-col gap-1 overflow-x-auto">
          {TABS.map((t) => (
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
        <a
          href="/"
          className="hidden md:block mt-3 px-3 py-2 text-xs opacity-70 hover:opacity-100 hover:underline"
        >
          ← Back to site
        </a>
      </aside>
      <section className="flex-1 min-w-0">
        <h1 className="font-display text-3xl mb-1">{tab}</h1>
        <p className="text-sm opacity-60 mb-4">
          {TABS.find((t) => t.id === tab)?.hint}
        </p>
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
