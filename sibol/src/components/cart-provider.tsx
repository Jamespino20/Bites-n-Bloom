"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type CartLine = {
  key: string;
  productId: string;
  name: string;
  variantId?: string;
  variantName?: string;
  addonIds: string[];
  addonNames: string[];
  unitPrice: number;
  quantity: number;
};

type CartCtx = {
  lines: CartLine[];
  add: (l: Omit<CartLine, "key">) => void;
  remove: (key: string) => void;
  setQty: (key: string, qty: number) => void;
  clear: () => void;
  total: number;
  count: number;
};

const Ctx = createContext<CartCtx | null>(null);
const LS_KEY = "sibol-cart-v1";

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) setLines(JSON.parse(raw) as CartLine[]);
    } catch {
      /* fresh cart */
    }
    // The tour embeds 2D pages in an iframe with its own CartProvider —
    // sync when that frame (or another tab) writes the cart.
    const onStorage = (e: StorageEvent) => {
      if (e.key !== LS_KEY || !e.newValue) return;
      try {
        setLines(JSON.parse(e.newValue) as CartLine[]);
      } catch {
        /* keep current cart */
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(lines));
    } catch {
      /* private mode */
    }
  }, [lines]);

  const add = useCallback((l: Omit<CartLine, "key">) => {
    const key = `${l.productId}|${l.variantId ?? ""}|${[...l.addonIds].sort().join(",")}`;
    setLines((prev) => {
      const hit = prev.find((x) => x.key === key);
      if (hit) {
        return prev.map((x) =>
          x.key === key ? { ...x, quantity: Math.min(20, x.quantity + l.quantity) } : x,
        );
      }
      return [...prev, { ...l, key }];
    });
  }, []);
  const remove = useCallback(
    (key: string) => setLines((prev) => prev.filter((x) => x.key !== key)),
    [],
  );
  const setQty = useCallback((key: string, qty: number) => {
    setLines((prev) =>
      qty <= 0
        ? prev.filter((x) => x.key !== key)
        : prev.map((x) => (x.key === key ? { ...x, quantity: Math.min(20, qty) } : x)),
    );
  }, []);
  const clear = useCallback(() => setLines([]), []);
  const { total, count } = useMemo(() => {
    return {
      total: lines.reduce((a, l) => a + l.unitPrice * l.quantity, 0),
      count: lines.reduce((a, l) => a + l.quantity, 0),
    };
  }, [lines]);

  return (
    <Ctx.Provider value={{ lines, add, remove, setQty, clear, total, count }}>
      {children}
    </Ctx.Provider>
  );
}

export function useCart(): CartCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCart outside CartProvider");
  return v;
}

export function peso(centavos: number): string {
  return "₱" + (centavos / 100).toFixed(2);
}
