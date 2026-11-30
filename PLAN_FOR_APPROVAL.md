# Sibol Cafe — 3D Ordering Screen: Approval Plan
**For:** Master AI Workstation approval
**Date:** Nov 30, 2026 — Demo: Tomorrow (live interactive)
**Decision locked:** Clean full-screen UI (not diegetic). Web now, React Native reuse.

## 1. Objective
Separate ordering page. Camera tweens to counter PC monitor → white flash → clean full UI loads. Menu grid is 2D for all items, 3D plating viewer for 12 hero items. Bouquets cut to 3 presets.

## 2. Constraints
- Live interactive demo tomorrow, time crunch.
- Real menu = ~90 SKUs (MENU SIBOL.pdf). Cannot model 90 dishes.
- Current Blender scene has 0 food/drink/flower production assets (173 blocking prims; only coffee surface + tasting cup + scatter placeholder flowers found in libs).
- Asset libraries (PolyHaven/Sketchfab/PolyPizza) and AI generators are OFF — kit must be procedural bpy (chibi/low-poly, flat colors + decals), which matches art direction.
- Mobile React Native version follows — no DOM-locked logic.

## 3. Scope Lock (confirmed)
12 heroes cover ~90 SKUs by vessel + palette swap. Source: `web/order/menu.demo.json`.

### Drinks (1 cup system, 5 heroes)
| Hero | Covers | Recipe |
|---|---|---|
| cafe-latte | 11 premium coffees | hotCup/tallCup + liquidColor + foamDisc + artDecal |
| ube-matcha | 5 matcha + Mont Blanc | bowl/tallCup + green/purple/pink/brown + creamTop |
| ube-latte-milk | 5 milk (16/22oz) | tallCup + liquid + drizzle + cookieTop |
| blue-lemonade | 7 sodas/teas/lemonades | tallCup + gradient + ice + lemonSlice |
| birthday-drink | 2 birthday | tallCup + frosting + sprinkles + candle |

### Food (1 plate system, 7 heroes)
| Hero | Covers | Recipe |
|---|---|---|
| beef-tapa-rice | ALL 16 rice meals | sizzlingPlate + riceDome + friedEgg + proteinSwap + tomato/cucumber |
| hungarian-sandwich | 1 | roundPlate + bun + sausage + friesPile |
| pepper-nachos | 2 nachos | roundPlate + chips + crumble + drizzle |
| calamares | 1 | roundPlate + rings + dipCup |
| buffalo-wings | 5 flavors x fries/rice | fryTray + wings + fries/riceDome + glaze |
| carbonara | 2 pasta | pastaPlate + noodleNest + sauceTint + sausageBits + garlicBread |
| choco-cookie | ALL 9 desserts | cookiePuck + baseTint + chipDots |

### Bouquets (3 presets only)
Preset A/B/C. No free placement. Customization = species multiselect + stem count + color. Layout = golden-angle spiral auto-arrange, stems auto-oriented to wrap cone. Same stem/bloom modules reused.

### Out of scope for tomorrow
- Remaining ~78 SKUs as unique 3D (they render as 2D cards mapped to hero recipe).
- Free-place bouquet editor.
- Checkout/payment, real POS, inventory.
- Diegetic monitor UI.

## 4. Architecture (web + RN shared)
```
web/order/menu.demo.json  <- single source of truth (already created)
web/order/foodkit.glb     <- ONE file, ~22 named nodes, 1-3MB target
web/order/runtime/        <- TS: loadKit(), buildRecipe(), plateAnimation(), bouquetArrange()
mobile/                   <- imports same JSON + GLB, react-three-fiber / expo-gl
```
Rules:
- Recipe = `{ vessel, modules[{node, pos, rot, scale, palette}], layerOrder }`. No DOM in runtime.
- Web viewer: Three.js + react-three-fiber. RN: same JSON via expo + `@react-three/fiber` + glTF loader.
- Thumbnails: reuse PDF photos / PNG exports for 2D grid. No 3D load until detail view.

## 5. Transition Spec (counter PC → order)
1. Click order → camera tween to monitor 1.2–1.5s. **Preload foodkit.glb + menu.demo.json during tween** (not after).
2. End frame: monitor screen plane fills viewport. Flash white 200ms at peak.
3. `router.push('/order')` at peak white. Detail 3D lazy-loads per hero on demand.
Failure mode avoided: flash-then-load = white hang. Load-then-flash = invisible swap.

## 6. Plating Animation (one system, not 12)
Per recipe layerOrder: vessel (0ms) → base (150ms) → protein/filling (300ms) → garnish/topping (450ms). Each module: scale 0.6→1 + y +0.15m→rest, ease-out-back, 350ms. ~30 lines, reused for all heroes + bouquets (blooms stagger outward).

## 7. Build Steps + Estimates
| # | Task | Owner | Est |
|---|---|---|---|
| 1 | Procedural foodkit part A: vessels (hotCup, tallCup, matchaBowl, sizzlingPlate, roundPlate, basket, pastaPlate, dipCup, cookiePuck) + materials | Blender | 1.5h |
| 2 | Part B: foods (riceDome, friedEgg, protein blobs x5, friesPile, noodleNest, chips, rings, wings, cookie, ice, lemon, candle, sprinkles) | Blender | 1.5h |
| 3 | Part C: bouquet (stem, 5 blooms, wrapCone, leaves) + export foodkit.glb + verify in web viewer | Blender | 1h |
| 4 | Runtime TS: loader + recipe builder + plating tween + bouquet arrange | Web | 2h |
| 5 | UI: MenuGrid (2D) + Detail (3D canvas) + Cart drawer + Addons (Espresso/Oat/Cream/Jelly) + size toggle (Hot/Iced, 16/22oz) | Web | 2h |
| 6 | Transition wiring: tween preload + flash + route + fallback if GLB fails (stay on 2D) | Web | 1h |
| 7 | Rehearsal buffer / perf trim (decimate, 1k textures max, Draco) | All | 1h |

Total ~10h, parallelizable Blender + Web after Step 1.

## 7b. Blender Kit Naming (enforced for runtime)
`VES_hotCup, VES_tallCup, VES_matchaBowl, VES_sizzlingPlate, VES_roundPlate, VES_wireBasket, VES_pastaPlate, VES_dipCup, MOD_riceDome, MOD_friedEgg, MOD_protein01-05, MOD_friesPile, MOD_noodleNest, MOD_chip, MOD_ring, MOD_wing, MOD_ice, MOD_lemonSlice, MOD_candle, MOD_sprinkle, MOD_stem, MOD_bloom01-05, MOD_wrapCone`. Origin at base, +Y up, metres.

## 8. Cut Line (in order, if slipping)
1. Combos basket → 2D only.
2. Birthday candle/sprinkle physics → static.
3. Drinks to 2 heroes (latte + lemonade) — food heroes carry demo.
4. Bouquet presets 3→2. Never cut: plating animation, preload-during-tween.

## 9. Risks
- Procedural food reads low-detail → mitigate: flat chibi shading + strong decals (latte art, drizzle, Sibol logo on cup).
- GLB too heavy for mobile → cap: no subdivision >1, shared materials, single 512px decal atlas.
- Live load hitch → fallback: detail view shows 2D photo if kit node missing; grid always works offline.

## 10. Approval Ask
Approve: (a) 12-hero + 3-preset scope lock, (b) single foodkit.glb + menu.demo.json contract for web/RN, (c) clean full UI + preload-during-tween transition, (d) cut line above.
On approval: start Task 1 (drink vessels) immediately.
