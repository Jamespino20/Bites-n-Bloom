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
  if (missing) return <p>Order {code} not found. Check the code.</p>;
  if (!order) return <p>Loading {code}…</p>;
  const idx = STEPS.indexOf(order.status);
  return (
    <div>
      <h1 className="font-display text-3xl mb-1">{order.claimCode}</h1>
      <p className="mb-4 font-bold text-sibol-green">
        {order.status === "CANCELLED" ? "Cancelled" : STEPS.slice(0, idx + 1).join(" → ")}
      </p>
      <div className="flex gap-1 mb-6">
        {STEPS.map((s, i) => (
          <div
            key={s}
            className={`h-2 flex-1 rounded-full ${i <= idx && order.status !== "CANCELLED" ? "bg-sibol-green" : "bg-sibol-sand"}`}
          />
        ))}
      </div>
      <div className="grid gap-2">
        {order.items.map((it, i) => (
          <div key={i} className="rounded-xl bg-white border border-sibol-sand p-3 flex justify-between text-sm">
            <span>
              {it.quantity}× {it.name}
            </span>
            <span>{peso(it.unitPrice * it.quantity)}</span>
          </div>
        ))}
      </div>
      <div className="font-bold text-xl mt-4">Total {peso(order.total)}</div>
      {order.status === "READY" && (
        <p className="mt-3 rounded-xl bg-sibol-green text-white p-3 text-sm">
          Ready for pickup — show this screen at the counter.
        </p>
      )}
      {typeof window !== "undefined" && code && (
        <div className="mt-3 rounded-xl bg-white border border-sibol-sand p-3 flex items-center gap-3">
          <QRCodeSVG value={`${window.location.origin}/track/${order.claimCode}`} size={96} />
          <p className="text-xs opacity-70">
            Claim QR — staff scan to verify <b>{order.claimCode}</b> at handoff.
          </p>
        </div>
      )}
    </div>
  );
}
