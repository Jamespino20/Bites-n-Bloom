"use client";

import { useEffect, useState } from "react";
import { useCart, peso } from "@/components/cart-provider";

type Variant = { id: string; name: string; priceAdjustment: number };
type Product = {
  id: string;
  name: string;
  details: string | null;
  basePrice: number;
  isSpecial?: boolean;
  variants: Variant[];
};
type Category = { id: string; name: string; products: Product[] };
type Addon = { id: string; name: string; price: number };

export default function MenuPage() {
  const [cats, setCats] = useState<Category[]>([]);
  const [addons, setAddons] = useState<Addon[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [sel, setSel] = useState<{ product: Product; variantId: string; addonIds: string[]; qty: number } | null>(null);
  const cart = useCart();

  useEffect(() => {
    fetch("/api/menu")
      .then((r) => r.json())
      .then((d) => {
        setCats(d.categories);
        setAddons(d.addons);
        setActive(d.categories[0]?.id ?? null);
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, []);

  const cat = cats.find((c) => c.id === active);
  const open = (product: Product) =>
    setSel({
      product,
      variantId: product.variants[0]?.id ?? "",
      addonIds: [],
      qty: 1,
    });

  const variant = sel?.product.variants.find((v) => v.id === sel.variantId);
  const addonSum = (sel?.addonIds ?? []).reduce(
    (a, id) => a + (addons.find((x) => x.id === id)?.price ?? 0),
    0,
  );
  const unit = (sel?.product.basePrice ?? 0) + (variant?.priceAdjustment ?? 0) + addonSum;

  return (
    <div>
      <h1 className="font-display text-3xl mb-4">Menu</h1>
      {!loaded && (
        <div aria-label="Loading menu">
          <div className="flex gap-2 overflow-hidden pb-2 mb-4" aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="h-9 w-24 shrink-0 rounded-full bg-sibol-sand/70 animate-pulse" />
            ))}
          </div>
          <div className="grid gap-3" aria-hidden>
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="rounded-xl bg-white/60 border border-sibol-sand p-4 flex justify-between items-center animate-pulse">
                <span className="h-5 w-40 rounded bg-sibol-sand/70" />
                <span className="h-5 w-16 rounded bg-sibol-sand/70" />
              </div>
            ))}
          </div>
        </div>
      )}
      {loaded && !cats.length && (
        <p className="text-sm opacity-70">The menu is empty right now — check back soon.</p>
      )}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-4">
        {cats.map((c) => (
          <button
            key={c.id}
            onClick={() => setActive(c.id)}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm border ${
              c.id === active ? "bg-sibol-green text-white" : "bg-white"
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>
      <div className="grid gap-3">
        {cat?.products.map((p) => (
          <div
            key={p.id}
            className="rounded-xl bg-white border border-sibol-sand p-4 flex justify-between items-center"
          >
            <div>
              <div className="font-bold">
                {p.name}
                {p.isSpecial && (
                  <span className="ml-2 rounded-full bg-sibol-gold/40 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-sibol-deep">
                    House special
                  </span>
                )}
              </div>
              {p.details && <div className="text-xs opacity-70 mt-0.5 max-w-md">{p.details}</div>}
              <div className="tnum text-sibol-green font-bold">{peso(p.basePrice)}</div>
            </div>
            <button
              onClick={() => open(p)}
              className="rounded-full bg-sibol-green text-white px-5 py-2 text-sm font-bold"
            >
              Add
            </button>
          </div>
        ))}
      </div>

      {sel && (
        <div
          className="fixed inset-0 bg-black/50 flex items-end justify-center z-20"
          onClick={() => setSel(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Customize ${sel.product.name}`}
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-lg rounded-t-2xl p-5 max-h-[85vh] overflow-auto"
          >
            <h2 className="font-display text-2xl">{sel.product.name}</h2>
            {sel.product.variants.length > 0 && (
              <div className="mt-3">
                <div className="text-sm font-bold mb-1">Size / style</div>
                <div className="flex flex-wrap gap-2">
                  {sel.product.variants.map((v) => (
                    <button
                      key={v.id}
                      onClick={() => setSel({ ...sel, variantId: v.id })}
                      className={`rounded-full px-3 py-1.5 text-sm border ${
                        v.id === sel.variantId ? "bg-sibol-green text-white" : ""
                      }`}
                    >
                      {v.name} {peso(sel.product.basePrice + v.priceAdjustment)}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="mt-3">
              <div className="text-sm font-bold mb-1">Add-ons</div>
              <div className="flex flex-wrap gap-2">
                {addons.map((a) => (
                  <button
                    key={a.id}
                    onClick={() =>
                      setSel({
                        ...sel,
                        addonIds: sel.addonIds.includes(a.id)
                          ? sel.addonIds.filter((x) => x !== a.id)
                          : [...sel.addonIds, a.id],
                      })
                    }
                    className={`rounded-full px-3 py-1.5 text-sm border ${
                      sel.addonIds.includes(a.id) ? "bg-sibol-green text-white" : ""
                    }`}
                  >
                    {a.name} +{peso(a.price)}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-3 mt-4">
              <button onClick={() => setSel({ ...sel, qty: Math.max(1, sel.qty - 1) })} className="border rounded-full w-9 h-9">−</button>
              <b>{sel.qty}</b>
              <button onClick={() => setSel({ ...sel, qty: Math.min(20, sel.qty + 1) })} className="border rounded-full w-9 h-9">+</button>
              <b className="ml-auto">{peso(unit * sel.qty)}</b>
            </div>
            <button
              onClick={() => {
                cart.add({
                  productId: sel.product.id,
                  name: sel.product.name,
                  variantId: sel.variantId || undefined,
                  variantName: variant?.name,
                  addonIds: sel.addonIds,
                  addonNames: sel.addonIds.map((id) => addons.find((a) => a.id === id)?.name ?? ""),
                  unitPrice: unit,
                  quantity: sel.qty,
                });
                setSel(null);
              }}
              className="w-full mt-3 rounded-xl bg-sibol-green text-white font-bold py-3"
            >
              Add to cart
            </button>
            <button onClick={() => setSel(null)} className="w-full mt-2 py-2 text-sm opacity-70">
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
