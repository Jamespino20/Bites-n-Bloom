"use client";

import type { CSSProperties } from "react";

export const NOTE_COLORS = [
  { name: "Butter", hex: "#f6e8a0" },
  { name: "Blush", hex: "#f3c6d4" },
  { name: "Mint", hex: "#d9e8c8" },
  { name: "Sky", hex: "#d4e6f0" },
  { name: "Lilac", hex: "#e3d5f2" },
  { name: "Peach", hex: "#f9dcc4" },
] as const;

const TILTS = [-1.4, 0.9, -0.6, 1.2, -1.0, 0.7];

/** Deterministic tilt so notes keep their lean across renders. */
export function tiltFor(seed: string, i: number) {
  let h = i * 31;
  for (let k = 0; k < seed.length; k++) h = (h * 33 + seed.charCodeAt(k)) >>> 0;
  return TILTS[h % TILTS.length];
}

export function StickyNote({
  body,
  color,
  handle,
  tilt = 0,
  pin = true,
  className = "",
}: {
  body: string;
  color?: string | null;
  handle?: string | null;
  tilt?: number;
  pin?: boolean;
  className?: string;
}) {
  return (
    <article
      style={{ background: color ?? "#f6e8a0", "--tilt": `${tilt}deg` } as CSSProperties}
      className={`sticky-note ${pin ? "" : "sticky-note--flat"} ${className}`}
    >
      <p className="sticky-note__body">{body}</p>
      {handle ? <p className="sticky-note__handle">— {handle}</p> : null}
    </article>
  );
}
