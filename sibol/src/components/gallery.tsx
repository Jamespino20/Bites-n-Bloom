"use client";

import { useState } from "react";
import { ProductPhoto } from "@/components/product-photo";
import { GALLERY } from "@/lib/product-images";

// "Fresh from the counter" strip. Gallery files are dropped in by the cafe
// team; the section stays hidden until at least one photo actually loads.
export function Gallery() {
  const [count, setCount] = useState(0);
  return (
    <section
      aria-label="Fresh from the counter"
      style={count === 0 ? { display: "none" } : undefined}
    >
      <h2 className="font-display text-2xl mb-3">Fresh from the counter</h2>
      <div className="flex gap-3 overflow-x-auto pb-2">
        {GALLERY.map((g) => (
          <ProductPhoto
            key={g.src}
            src={g.src}
            alt={g.alt}
            eager
            onLoad={() => setCount((c) => c + 1)}
            className="h-44 w-auto shrink-0 rounded-xl object-cover"
          />
        ))}
      </div>
    </section>
  );
}
