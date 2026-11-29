// Sibol price math — centavos everywhere, server is the authority.
// P = B + S + A (base + size/temp adjustment + add-ons); T = Q × P.

export type PricedSelection = {
  basePrice: number;
  variantAdjustment?: number;
  addonPrices?: number[];
  quantity?: number;
};

export function unitPrice(sel: PricedSelection): number {
  const addons = (sel.addonPrices ?? []).reduce((a, b) => a + b, 0);
  return sel.basePrice + (sel.variantAdjustment ?? 0) + addons;
}

export function lineTotal(sel: PricedSelection): number {
  const qty = Math.max(1, Math.floor(sel.quantity ?? 1));
  return unitPrice(sel) * qty;
}

export function cartTotal(lines: PricedSelection[]): number {
  return lines.reduce((a, l) => a + lineTotal(l), 0);
}

export function formatPeso(centavos: number): string {
  return "₱" + (centavos / 100).toFixed(2);
}

const CLAIM_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function makeClaimCode(): string {
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += CLAIM_ALPHABET[Math.floor(Math.random() * CLAIM_ALPHABET.length)];
  }
  return `SB-${suffix}`;
}
