# Sibol Cafe — Defense Script
**Capstone Defense · Batch 2 · ~10 minutes + Q&A**

> Rehearse with the live site open in two tabs (tour + admin) and one
> order pre-staged at READY. If anything lags, narrate over it — every
> step below has a fallback line.

---

## 0. Pre-defense checklist (night before)

- [ ] Production loads: `sibolcoffeeandflowers-kloudexa.vercel.app`
- [ ] One order staged: place an order, advance it to **READY** in Queue
- [ ] Wall has 3–5 approved notes (cork board looks alive in 3D)
- [ ] 2 printed copies of `docs/Sibol-Cafe-Docs.md`
- [ ] Phone hotspot as backup internet; site is fully usable on mobile data
- [ ] Admin logged in on your machine (passcode + Google)

---

## 1. Opening — the problem (1 min)

> "Sibol Cafe in Pinaod, San Ildefonso, Bulacan sells coffee, meals, and
> bouquets — but during rush hours, ordering meant standing in line twice:
> once to order, once to claim. Our system removes the first queue. Guests
> order ahead from their phones, get a claim code, and pay cash on pickup.
> And because a cafe is a *place*, we built the cafe itself into the site —
> a 3D tour where two chibi baristas guide you from the entrance to the
> Freedom Wall."

Say the stack once, plainly: **Next.js 16, Neon Postgres, Auth.js,
Vercel hosting, cash on pickup — no online payments by design.**

---

## 2. Live demo — guest flow (4 min)

**Act 1 — the tour (90 sec).** Open `/tour`. Narrate: exterior approach,
enter, Counter stop — *"Loreen greets you and faces you wherever the
camera goes."* Click through Order PC, Zhai, Freedom Wall. Point out the
live cork board: *"every note pinned here is a real database row painted
onto the 3D board."*

*Fallback: if the 3D scene is slow on panel wifi, say "the scene streams
~50MB of compressed models — I'll continue on the 2D menu" and go to
`/menu`. Never wait in silence.*

**Act 2 — order ahead (90 sec).** `/menu` → open a product, pick a
variant and add-on, Add. `/checkout` → name, Place order. Stress:
*"Prices are recomputed on the server — whatever the browser sends, the
database decides."* Show the claim code screen.

**Act 3 — track + claim (60 sec).** `/track/SB-XXXX` → stepper,
READY banner, claim QR. Flip to the admin tab: Queue → advance the
staged order to CLAIMED, or scan the QR via the Claim tab.

**Act 4 — wall (30 sec).** `/wall` → pin a note ("Hello from Batch 2!"),
note: *"it appears after staff approval — nothing unmoderated ever
reaches the public wall or the 3D board."*

---

## 3. Live demo — staff flow (2 min)

Open `/admin`. Walk the sidebar: **Dashboard** (live numbers), **Queue**
(advance an order), **Claim** (one-click READY handoff), **Menu**
(hide an item — *"the customer menu updates"*), **Wall** (approve the
note you just pinned, watch it appear), **Team** (roles), **Reports**.
Say the access model in one breath: *"Google sign-in resolves roles —
STAFF, FLORIST, ADMIN — and the Team API refuses everyone else. The
counter passcode covers shared devices at staff-level trust only."*

---

## 4. Architecture (2 min — one breath per layer)

- **Frontend:** Next.js App Router + Tailwind. One bold choice: the 3D
  tour and the 2D shop share one codebase and one database — the menu
  overlay inside the tour *is* the menu page.
- **Data:** Neon Postgres via Prisma. Server recomputes every price;
  claim codes are unique; guests are capped at 3 open orders.
- **Realtime without websockets:** 5–15s polling. Deliberate — it works
  on cafe wifi and phones, costs nothing, and order tracking doesn't
  need millisecond latency.
- **3D:** Blender-built interior, KTX2-compressed models (139MB → 47MB),
  instanced trees, characters with authored clips. Tour is view-only by
  design — customers look, staff act in 2D.
- **Auth:** Auth.js Google JWT plus a staff passcode for shared counter
  devices. Passcode can never reach ADMIN — Team management needs a
  Google ADMIN role.

---

## 5. Scope, limits, what's next (1 min)

In scope and done: full order lifecycle, moderation, role consoles,
3D↔2D integration, printed docs. Honest limits: polling instead of
push, no online payments (cash on pickup is the cafe's policy), product
photos roll out per category, wall shows the 12 latest notes on the
3D board. Next: table reservations, sales export, push notifications.

---

## 6. Q&A bank (likely questions, 30-second answers)

**Why polling instead of websockets?**
Order status changes a few times per order and guests stare at it for
minutes. Polling every 5s is simple, survives bad wifi, needs no
connection server, and costs zero on serverless. Websockets would add
infrastructure for latency nobody needs.

**How do you stop users from tampering with prices?**
The browser sends product IDs and quantities only. The API re-reads
prices from the database and recomputes every line — a forged total is
ignored. Unavailable items return a named 409 and the order is rejected.

**Why no online payments?**
The cafe's policy is cash on pickup. Building payments would add PCI
scope and fees for a shop that settles at the counter. The claim code +
QR *is* the settlement handshake.

**What stops a random person opening /admin?**
Two gates: the console checks a staff session, and every admin API
re-checks server-side. The passcode cookie alone can never touch Team
management — that endpoint requires a Google ADMIN role, and the first
admin is bootstrapped by script, not by request.

**What if two staff claim the same order?**
Claim is a single atomic status transition; the second attempt finds
the order already CLAIMED and gets an error, not a double handoff.

**Why is the 3D tour view-only?**
Customers browse; actions happen in 2D where forms, validation, and
accessibility live. A draggable 3D scene would complicate the two
things the tour must do: load fast and never break the shop.

**How big is the 3D scene and how did you keep it fast?**
~47MB after KTX2 texture compression (down from 139), instanced
vegetation, no per-frame allocations in the tour loop, and GLBs served
from edge storage — not bundled with the app.

**What breaks at scale?**
Polling fan-out past a few hundred concurrent trackers; the fix is
already shaped — the poll endpoints are cacheable per order and the
intervals back off. The database and hosting both scale past this
cafe's traffic without changes.

**What did YOU build vs. libraries?**
Tour engine, chibi direction, cork-board painter, ordering/pricing/
claim logic, moderation, and role consoles are ours. Next.js, Prisma,
Auth.js, Tailwind, and three.js are the platform — we used them; we
didn't rewrite them.

---

## 7. Closer (15 sec)

> "Sibol means *sprout*. The site grows the way the cafe does — order
> ahead, claim at the counter, leave a note on the wall. Thank you —
> we're ready for your questions."
