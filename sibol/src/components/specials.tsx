"use client";

import { useEffect, useState } from "react";
import { peso } from "@/components/cart-provider";

type Product = { id: string; name: string; basePrice: number; isSpecial: boolean };

export function Specials() {
  const [items, setItems] = useState<Product[]>([]);
  useEffect(() => {
    fetch("/api/menu")
      .then((r) => r.json())
      .then((d) => {
        const all: Product[] = d.categories.flatMap(
          (c: { products: Product[] }) => c.products,
        );
        setItems(all.filter((p) => p.isSpecial).slice(0, 4));
      })
      .catch(() => {});
  }, []);
  if (!items.length) return null;
  return (
    <section>
      <h2 className="font-display text-2xl mb-3">House specials</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {items.map((p) => (
          <a
            key={p.id}
            href="/menu"
            className="rounded-xl bg-white p-4 shadow-sm border border-sibol-sand flex justify-between items-center"
          >
            <span className="font-bold">{p.name}</span>
            <span className="text-sibol-green font-bold">{peso(p.basePrice)}</span>
          </a>
        ))}
      </div>
    </section>
  );
}
