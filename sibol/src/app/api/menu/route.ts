import { NextResponse } from "next/server";
import { db } from "@/prisma/db";

// GET /api/menu — public menu: available categories, products, variants, addons.
export async function GET() {
  const categories = await db.orm.public.Category.orderBy((c) =>
    c.position.asc(),
  ).all();
  const out = [];
  for (const c of categories) {
    const products = await db.orm.public.Product.where({
      categoryId: c.id,
    }).all();
    const listed = products.filter((p) => p.available);
    const withVariants = [];
    for (const p of listed) {
      const variants = await db.orm.public.ProductVariant.where({
        productId: p.id,
      }).all();
      withVariants.push({ ...p, variants });
    }
    out.push({ ...c, products: withVariants });
  }
  const addons = await db.orm.public.Addon.where({ available: true }).all();
  return NextResponse.json({ categories: out, addons });
}
