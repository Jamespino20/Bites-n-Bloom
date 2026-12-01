"use client";

import { useEffect, useRef, useState } from "react";
import { useCart, peso } from "@/components/cart-provider";
import { ProductPhoto } from "@/components/product-photo";
import { CATEGORY_META, productImage } from "@/lib/product-images";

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
  const dialogRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const cart = useCart();

  useEffect(() => {
    if (!sel) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    // Focus the dialog on open, keep Tab inside it, restore focus on close.
    const first = dialog.querySelector<HTMLElement>("button, input, textarea");
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSel(null);
        return;
      }
      if (e.key !== "Tab") return;
      const items = Array.from(
        dialog.querySelectorAll<HTMLElement>("button:not([disabled]), input, textarea"),
      );
      if (!items.length) return;
      const head = items[0];
      const tail = items[items.length - 1];
      if (e.shiftKey && document.activeElement === head) {
        e.preventDefault();
        tail.focus();
      } else if (!e.shiftKey && document.activeElement === tail) {
        e.preventDefault();
        head.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const opener = openerRef.current;
    return () => {
      document.removeEventListener("keydown", onKey);
      // Defer to after React removes the dialog; focusing while it is still
      // mounted lets the browser fall back to <body>.
      requestAnimationFrame(() => opener?.focus());
    };
  }, [sel]);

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
  const open = (product: Product) => {
    openerRef.current = document.activeElement as HTMLButtonElement;
    setSel({
      product,
      variantId: product.variants[0]?.id ?? "",
      addonIds: [],
      qty: 1,
    });
  };

  const variant = sel?.product.variants.find((v) => v.id === sel.variantId);
  const addonSum = (sel?.addonIds ?? []).reduce(
    (a, id) => a + (addons.find((x) => x.id === id)?.price ?? 0),
    0,
  );
  const unit = (sel?.product.basePrice ?? 0) + (variant?.priceAdjustment ?? 0) + addonSum;

  return (
    <div>
      <h1 className="font-display text-3xl mb-1">Menu</h1>
      <p className="text-sm opacity-80 mb-4">
        You&apos;re ordering from the cafe you just walked through.
      </p>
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
            aria-pressed={c.id === active}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm border ${
              c.id === active ? "bg-sibol-green text-white" : "bg-white"
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>
      {cat && (
        <CategorySection
          key={cat.id}
          name={cat.name}
          products={cat.products}
          open={open}
        />
      )}

      {sel && (
        <div
          className="fixed inset-0 bg-black/50 flex items-end justify-center z-20"
          onClick={() => setSel(null)}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={`Customize ${sel.product.name}`}
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-lg rounded-t-2xl p-5 max-h-[85vh] overflow-auto"
          >
            <ProductPhoto
              src={productImage(sel.product.name)}
              alt={sel.product.name}
              className="mb-3 h-40 w-full rounded-xl object-cover"
            />
            <h2 className="font-display text-2xl">{sel.product.name}</h2>
            {sel.product.variants.length > 0 && (
              <div className="mt-3">
                <div className="text-sm font-bold mb-1">Size / style</div>
                <div className="flex flex-wrap gap-2">
                  {sel.product.variants.map((v) => (
                    <button
                      key={v.id}
                      onClick={() => setSel({ ...sel, variantId: v.id })}
                      aria-pressed={v.id === sel.variantId}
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
                    aria-pressed={sel.addonIds.includes(a.id)}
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
              <button aria-label="Decrease quantity" onClick={() => setSel({ ...sel, qty: Math.max(1, sel.qty - 1) })} className="border rounded-full w-9 h-9">−</button>
              <b aria-live="polite">{sel.qty}</b>
              <button aria-label="Increase quantity" onClick={() => setSel({ ...sel, qty: Math.min(20, sel.qty + 1) })} className="border rounded-full w-9 h-9">+</button>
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
            <button onClick={() => setSel(null)} className="w-full mt-2 py-2 text-sm opacity-80">
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function CategorySection({
  name,
  products,
  open,
}: {
  name: string;
  products: Product[];
  open: (p: Product) => void;
}) {
  const meta = CATEGORY_META[name];
  return (
    <div>
      <div className="sm:grid sm:grid-cols-[1fr_220px] sm:gap-6 sm:items-start">
        <div>
          <h2 className="font-display text-4xl">{name}</h2>
          {meta?.tagline && <p className="mt-1 text-sm opacity-80">{meta.tagline}</p>}
        </div>
        <ProductPhoto
          src={meta?.photo}
          alt={`${name} selection`}
          className="mt-3 h-40 w-full rounded-2xl object-cover sm:mt-0"
        />
      </div>
      <div className="mt-2">
        {products.map((p) => {
          const prices = p.variants.length
            ? (() => {
                const all = p.variants.map((v) => p.basePrice + v.priceAdjustment);
                const lo = Math.min(...all);
                const hi = Math.max(...all);
                return lo === hi ? peso(lo) : `${peso(lo)}–${peso(hi)}`;
              })()
            : peso(p.basePrice);
          return (
            <div
              key={p.id}
              className="flex items-baseline gap-2 border-b border-sibol-sand/60 py-2.5"
            >
              <div className="min-w-0 flex-1">
                <div className="font-bold">
                  {p.name}
                  {p.isSpecial && (
                    <span className="ml-2 rounded-full bg-sibol-gold/40 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-sibol-deep">
                      House special
                    </span>
                  )}
                </div>
                {p.details && <div className="text-xs opacity-80 mt-0.5">{p.details}</div>}
              </div>
              <span
                aria-hidden
                className="mx-1 hidden min-w-6 flex-1 border-b-2 border-dotted border-sibol-sand/70 sm:block"
              />
              <div className="tnum shrink-0 font-bold text-sibol-green">{prices}</div>
              <button
                onClick={() => open(p)}
                aria-label={`Add ${p.name} to cart`}
                className="shrink-0 self-center rounded-full bg-sibol-green text-white px-5 py-2 text-sm font-bold"
              >
                Add
              </button>
            </div>
          );
        })}
      </div>
      {meta?.footnote && <p className="mt-3 text-xs opacity-80">{meta.footnote}</p>}
    </div>
  );
}
