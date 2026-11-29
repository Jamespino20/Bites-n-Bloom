// Seed real Sibol menu + addons. Run after `prisma db init` with DATABASE_URL set:
//   npx tsx prisma/seed.ts
// Idempotent — safe to re-run.
import { db } from "../src/prisma/db";
import { MENU, ADDONS } from "../src/lib/menu-data";

async function upsertAddon(name: string, price: number) {
  const existing = await db.orm.public.Addon.where({ name }).first();
  if (existing) {
    await db.orm.public.Addon.where({ name }).update({ price, available: true });
    return existing;
  }
  return db.orm.public.Addon.create({ name, price, available: true });
}

async function main() {
  for (const addon of ADDONS) {
    await upsertAddon(addon.name, addon.price);
  }
  let position = 0;
  for (const cat of MENU) {
    let category = await db.orm.public.Category.where({ name: cat.name }).first();
    if (!category) {
      category = await db.orm.public.Category.create({
        name: cat.name,
        position: position++,
      });
    }
    for (const p of cat.products) {
      const id = `${category.id}:${p.name}`;
      let product = await db.orm.public.Product.first({ id });
      if (!product) {
        product = await db.orm.public.Product.create({
          id,
          categoryId: category.id,
          name: p.name,
          details: p.details ?? null,
          basePrice: p.basePrice,
          isSpecial: p.isSpecial ?? false,
        });
      } else {
        await db.orm.public.Product.where({ id }).update({
          basePrice: p.basePrice,
          details: p.details ?? null,
          isSpecial: p.isSpecial ?? false,
          available: true,
        });
      }
      for (const v of p.variants ?? []) {
        const vid = `${product.id}:${v.name}`;
        const existing = await db.orm.public.ProductVariant.first({ id: vid });
        if (!existing) {
          await db.orm.public.ProductVariant.create({
            id: vid,
            productId: product.id,
            name: v.name,
            priceAdjustment: v.priceAdjustment,
          });
        } else {
          await db.orm.public.ProductVariant.where({ id: vid }).update({
            priceAdjustment: v.priceAdjustment,
          });
        }
      }
    }
  }
  console.log("Menu seeded:", MENU.length, "categories.");
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
