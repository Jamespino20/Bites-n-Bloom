"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { peso } from "@/components/cart-provider";

type Tracked = {
  claimCode: string;
  status: string;
  total: number;
  items: { name: string; quantity: number; unitPrice: number }[];
};

const STEPS = ["PENDING", "CONFIRMED", "PREPARING", "READY", "CLAIMED"];

export function Tracker({ code: codeProp }: { code?: string }) {
  const params = useParams<{ code: string }>();
  const code = codeProp ?? params?.code;
  const [order, setOrder] = useState<Tracked | null>(null);
  const [missing, setMissing] = useState(false);

  const load = useCallback(async () => {
    if (!code) return;
    const res = await fetch(`/api/orders/${code}`);
    if (res.status === 404) {
      setMissing(true);
      return;
    }
    if (res.ok) setOrder(await res.json());
  }, [code]);

  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [load]);

  if (!code) return <p>Enter your claim code to track your order.</p>;
  if (missing)
    return (
      <div>
        <h1 className="font-display text-3xl mb-1">{code}</h1>
        <p className="text-sm opacity-70">
          Order not found — check the code on your receipt, then try again.
        </p>
      </div>
    );
  if (!order)
    return (
      <div aria-label={`Loading ${code}`}>
        <div className="h-9 w-40 rounded bg-sibol-sand/70 animate-pulse" />
        <div className="mt-4 flex gap-1" aria-hidden>
          {STEPS.map((s) => (
            <div key={s} className="h-2 flex-1 rounded-full bg-sibol-sand/60 animate-pulse" />
          ))}
        </div>
        <div className="mt-4 grid gap-2" aria-hidden>
          {[0, 1].map((i) => (
            <div key={i} className="h-12 rounded-xl bg-white/60 border border-sibol-sand animate-pulse" />
          ))}
        </div>
      </div>
    );
  const idx = STEPS.indexOf(order.status);
  const cancelled = order.status === "CANCELLED";
  const claimed = order.status === "CLAIMED";
  const GUEST: Record<string, string> = {
    PENDING: "Order received",
    CONFIRMED: "We're on it",
    PREPARING: "Freshly brewing",
    READY: "Ready for you",
    CLAIMED: "Claimed — enjoy!",
  };
  const headline = cancelled
    ? "Cancelled — ask the counter if this looks wrong"
    : `${GUEST[order.status] ?? "Order update"} · ${order.claimCode}`;
  return (
    <div>
      <h1 className="tnum font-display text-3xl mb-1">{order.claimCode}</h1>
      <p
        role="status"
        aria-live="polite"
        className={`mb-4 font-bold ${cancelled ? "text-red-700" : "text-sibol-green"}`}
      >
        {headline}
      </p>
      <div className="flex gap-1 mb-1" aria-hidden>
        {STEPS.map((s, i) => (
          <div
            key={s}
            className={`h-2 flex-1 rounded-full ${i <= idx && !cancelled ? "bg-sibol-green" : "bg-sibol-sand"}`}
          />
        ))}
      </div>
      <div className="mb-6 flex justify-between text-[11px] font-bold uppercase tracking-wide opacity-80" aria-hidden>
        <span>Received</span>
        <span>Ready</span>
        <span>Claimed</span>
      </div>
      <div className="grid gap-2">
        {order.items.map((it, i) => (
          <div key={i} className="rounded-xl bg-white border border-sibol-sand p-3 flex justify-between text-sm">
            <span>
              {it.quantity}× {it.name}
            </span>
            <span className="tnum">{peso(it.unitPrice * it.quantity)}</span>
          </div>
        ))}
      </div>
      <div className="tnum font-bold text-xl mt-4">Total {peso(order.total)}</div>
      {order.status === "READY" && (
        <p className="mt-3 rounded-xl bg-sibol-green text-white p-3 text-sm">
          Ready for pickup — show this screen at the counter.
        </p>
      )}
      {claimed && (
        <p className="mt-3 rounded-xl bg-sibol-sand p-3 text-sm">
          Already claimed at the counter.
        </p>
      )}
      {typeof window !== "undefined" && code && !claimed && !cancelled && (
        <div className="mt-3 rounded-xl bg-white border border-sibol-sand p-3 flex items-center gap-3">
          <QRCodeSVG
            value={`${window.location.origin}/track/${order.claimCode}`}
            size={96}
            aria-hidden="true"
          />
          <p className="text-xs opacity-80">
            Show this QR at the counter to claim <b>{order.claimCode}</b>.
          </p>
        </div>
      )}
    </div>
  );
}
