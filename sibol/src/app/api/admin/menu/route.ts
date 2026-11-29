import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { isStaff } from "@/lib/admin";

// PATCH /api/admin/menu { productId, available?, basePrice? } — menu management.
// Prices are centavos; availability flips instantly on the customer menu.
export async function PATCH(req: Request) {
  if (!(await isStaff())) {
    return NextResponse.json({ error: "Staff only." }, { status: 401 });
  }
  let body: { productId?: string; available?: boolean; basePrice?: number };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }
  const product = await db.orm.public.Product.first({ id: body.productId ?? "" });
  if (!product) return NextResponse.json({ error: "Not found." }, { status: 404 });
  const patch: { available?: boolean; basePrice?: number } = {};
  if (typeof body.available === "boolean") patch.available = body.available;
  if (typeof body.basePrice === "number" && body.basePrice > 0) {
    patch.basePrice = Math.floor(body.basePrice);
  }
  if (!Object.keys(patch).length) {
    return NextResponse.json({ error: "Nothing to change." }, { status: 400 });
  }
  await db.orm.public.Product.where({ id: product.id }).update(patch);
  return NextResponse.json({ ok: true });
}
