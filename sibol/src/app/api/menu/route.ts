import { NextResponse } from "next/server";
import { db } from "@/prisma/db";

// GET /api/menu — public menu: available categories, products, variants, addons.
// 3 queries total (was N+1: per-category + per-product). Edge-cached 30s.
export async function GET() {
  const [categories, products, variants, addons] = await Promise.all([
    db.orm.public.Category.orderBy((c) => c.position.asc()).all(),
    db.orm.public.Product.where({ available: true }).all(),
    db.orm.public.ProductVariant.all(),
    db.orm.public.Addon.where({ available: true }).all(),
  ]);
  const variantsByProduct = new Map<string, typeof variants>();
  for (const v of variants) {
    const list = variantsByProduct.get(v.productId);
    if (list) list.push(v);
    else variantsByProduct.set(v.productId, [v]);
  }
  const out = categories.map((c) => ({
    ...c,
    products: products
      .filter((p) => p.categoryId === c.id)
      .map((p) => ({ ...p, variants: variantsByProduct.get(p.id) ?? [] })),
  }));
  return NextResponse.json(
    { categories: out, addons },
    { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=300" } },
  );
}
