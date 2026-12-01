"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCart, peso } from "@/components/cart-provider";

export default function CheckoutPage() {
  const cart = useCart();
  const router = useRouter();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guestName: name.trim() || "Walk-in",
          items: cart.lines.map((l) => ({
            productId: l.productId,
            variantId: l.variantId,
            addonIds: l.addonIds,
            quantity: l.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Checkout failed.");
      cart.clear();
      try {
        localStorage.setItem("sibol-claim", data.claimCode);
      } catch {
        /* private mode — track page still works via URL */
      }
      router.push(`/track/${data.claimCode}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Checkout failed.");
    } finally {
      setBusy(false);
    }
  };

  if (!cart.lines.length) {
    return (
      <div>
        <h1 className="font-display text-3xl mb-4">Cart</h1>
        <p className="opacity-70">
          Empty — <Link href="/menu" className="underline">tap Add on the menu</Link>.
        </p>
      </div>
    );
  }
  return (
    <div>
      <h1 className="font-display text-3xl mb-4">Cart</h1>
      <div className="grid gap-2 mb-4">
        {cart.lines.map((l) => (
          <div key={l.key} className="rounded-xl bg-white border border-sibol-sand p-3 flex items-center gap-2">
            <div className="flex-1">
              <div className="font-bold text-sm">{l.name}</div>
              <div className="text-xs opacity-70">
                {[l.variantName, ...l.addonNames].filter(Boolean).join(" · ")} ·{" "}
                {peso(l.unitPrice)} × {l.quantity}
              </div>
            </div>
            <button onClick={() => cart.setQty(l.key, l.quantity - 1)} className="border rounded-full w-8 h-8">−</button>
            <button onClick={() => cart.setQty(l.key, l.quantity + 1)} className="border rounded-full w-8 h-8">+</button>
          </div>
        ))}
      </div>
      <div className="tnum font-bold text-xl mb-4">Total {peso(cart.total)}</div>
      <label htmlFor="checkout-name" className="text-sm font-bold">
        Name for reservation
      </label>
      <input
        id="checkout-name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="e.g. Maria"
        autoComplete="name"
        className="mt-1 w-full rounded-xl border border-sibol-sand bg-white p-3 mb-3 outline-none focus:border-sibol-green"
      />
      {error && <p role="alert" className="text-red-700 text-sm mb-3">{error}</p>}
      <button
        onClick={submit}
        disabled={busy}
        className="w-full rounded-xl bg-sibol-green text-white font-bold py-3 disabled:opacity-50"
      >
        {busy ? "Placing…" : "Place order — cash on pickup"}
      </button>
    </div>
  );
}
