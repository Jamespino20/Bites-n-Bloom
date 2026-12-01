"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { peso } from "@/components/cart-provider";
import { ProductPhoto } from "@/components/product-photo";
import { productImage } from "@/lib/product-images";

type Product = { id: string; name: string; basePrice: number; isSpecial: boolean };

export function Specials() {
  const [items, setItems] = useState<Product[] | null>(null);
  useEffect(() => {
    fetch("/api/menu")
      .then((r) => r.json())
      .then((d) => {
        const all: Product[] = d.categories.flatMap(
          (c: { products: Product[] }) => c.products,
        );
        setItems(all.filter((p) => p.isSpecial).slice(0, 4));
      })
      .catch(() => setItems([]));
  }, []);
  if (!items) {
    return (
      <section aria-label="Loading specials">
        <h2 className="font-display text-2xl mb-3">House specials</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="rounded-xl bg-white/60 border border-sibol-sand p-4 flex justify-between items-center animate-pulse">
              <span className="h-5 w-32 rounded bg-sibol-sand/70" />
              <span className="h-5 w-16 rounded bg-sibol-sand/70" />
            </div>
          ))}
        </div>
      </section>
    );
  }
  if (!items.length) return null;
  return (
    <section>
      <h2 className="font-display text-2xl mb-3">House specials</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {items.map((p) => (
          <Link
            key={p.id}
            href="/menu"
            className="rounded-xl bg-white shadow-sm border border-sibol-sand overflow-hidden hover:shadow-md transition"
          >
            <ProductPhoto
              src={productImage(p.name)}
              alt={p.name}
              className="h-32 w-full object-cover"
            />
            <div className="p-4 flex justify-between items-center">
              <span className="font-bold">{p.name}</span>
              <span className="tnum text-sibol-green font-bold">{peso(p.basePrice)}</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
