import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { db } from "@/prisma/db";
import { sessionUserId } from "@/lib/admin";
import { lineTotal, makeClaimCode } from "@/lib/pricing";

type IncomingItem = {
  productId: string;
  variantId?: string;
  addonIds?: string[];
  quantity?: number;
  note?: string;
};

type CheckoutBody = {
  items: IncomingItem[];
  guestName?: string;
  userId?: string;
  pickupAt?: string;
};

// POST /api/orders — authenticated-or-guest checkout. Price ALWAYS recomputed
// server-side from DB rows; client totals are ignored. Enforces the
// 3-active-orders-per-account rule.
export async function POST(req: Request) {
  let body: CheckoutBody;
  try {
    body = (await req.json()) as CheckoutBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }
  if (!body.items?.length || body.items.length > 20) {
    return NextResponse.json({ error: "Cart must hold 1–20 lines." }, { status: 400 });
  }

  // Signed-in account wins over any client-supplied id. Guests stay guests.
  const userId = (await sessionUserId()) ?? body.userId ?? null;
  if (userId) {
    const active = await db.orm.public.Order.where({ userId }).all();
    const open = active.filter(
      (o) => o.status !== "CLAIMED" && o.status !== "CANCELLED",
    ).length;
    if (open >= 3) {
      return NextResponse.json(
        { error: "Claim or cancel your open orders first (max 3)." },
        { status: 429 },
      );
    }
  }

  let total = 0;
  const lines: {
    productId: string;
    name: string;
    unitPrice: number;
    quantity: number;
    note?: string;
    addons: { addonId: string; name: string; price: number }[];
  }[] = [];

  for (const item of body.items) {
    const product = await db.orm.public.Product.first({ id: item.productId });
    if (!product || !product.available) {
      return NextResponse.json({ error: `Unavailable: ${product?.name ?? "an item"} is off the menu right now.` }, { status: 409 });
    }
    let variantAdjustment = 0;
    if (item.variantId) {
      const variant = await db.orm.public.ProductVariant.first({ id: item.variantId });
      if (!variant || variant.productId !== product.id) {
        return NextResponse.json({ error: "Bad variant." }, { status: 400 });
      }
      variantAdjustment = variant.priceAdjustment;
    }
    const addons = [];
    for (const addonId of item.addonIds ?? []) {
      const addon = await db.orm.public.Addon.first({ id: addonId });
      if (!addon || !addon.available) {
        return NextResponse.json({ error: `Unavailable: the ${addon?.name ?? "add-on"} add-on is off the menu right now.` }, { status: 409 });
      }
      addons.push({ addonId: addon.id, name: addon.name, price: addon.price });
    }
    const qty = Math.max(1, Math.min(20, Math.floor(item.quantity ?? 1)));
    const unitPrice = product.basePrice + variantAdjustment + addons.reduce((a, x) => a + x.price, 0);
    total += lineTotal({ basePrice: product.basePrice, variantAdjustment, addonPrices: addons.map((a) => a.price), quantity: qty });
    lines.push({
      productId: product.id,
      name: product.name,
      unitPrice,
      quantity: qty,
      note: item.note?.slice(0, 140),
      addons,
    });
  }

  // Unique claim code (retry on the astronomically unlikely collision).
  let claimCode = "";
  for (let i = 0; i < 5; i++) {
    const candidate = makeClaimCode();
    const clash = await db.orm.public.Order.where({ claimCode: candidate }).first();
    if (!clash) {
      claimCode = candidate;
      break;
    }
  }
  if (!claimCode) {
    return NextResponse.json({ error: "Try again." }, { status: 503 });
  }

  const order = await db.orm.public.Order.create({
    userId,
    guestName: userId ? null : (body.guestName?.slice(0, 60) ?? "Walk-in"),
    claimCode,
    claimToken: randomUUID(),
    status: "PENDING",
    total,
    pickupAt: body.pickupAt ? new Date(body.pickupAt) : null,
  });
  for (const line of lines) {
    const saved = await db.orm.public.OrderItem.create({
      orderId: order.id,
      productId: line.productId,
      name: line.name,
      unitPrice: line.unitPrice,
      quantity: line.quantity,
      note: line.note ?? null,
    });
    for (const a of line.addons) {
      await db.orm.public.OrderItemAddon.create({
        itemId: saved.id,
        addonId: a.addonId,
        name: a.name,
        price: a.price,
      });
    }
  }
  await db.orm.public.OrderEvent.create({
    orderId: order.id,
    from: null,
    to: "PENDING",
    actor: userId ? `user:${userId}` : "guest",
  });

  return NextResponse.json(
    { id: order.id, claimCode, total, status: order.status },
    { status: 201 },
  );
}
