# Sibol Cafe: Bites & Blooms — Scope and Limitations

## Scope

1. **Ordering (2D web).** The system covers the full customer flow: menu
   browsing across eleven categories (coffee, matcha, milk-based drinks,
   refreshments, snacks, pasta, desserts, chicken wings, rice meals, birthday
   drinks, and bouquets & flowers), cart, cash-on-pickup checkout, claim
   codes with QR, and live order tracking.
2. **Staff operations.** Role-based consoles cover the order queue with
   status advancement, claim verification with double-claim protection,
   menu availability toggles, Freedom Wall moderation, member role
   management, and sales reports with an activity feed.
3. **Community wall.** Guests and signed-in users may post notes; notes show
   publicly only after staff approval, both on the 2D page and on the 3D
   bulletin board inside the virtual cafe.
4. **3D showcase.** A guided, view-only 3D tour (exterior diorama, entrance,
   counter, ordering point, critic's corner, community wall) with animated
   characters, plus handoff points into the 2D ordering and wall modules.
5. **Users and access.** Guests may browse, order, and post. Google sign-in
   unlocks order history and, for staff roles (cashier/staff, florist,
   administrator), the corresponding console modules. Company roles do not
   see customer modules and vice versa.

## Limitations

1. **Payment.** Cash on pickup only; no online payment gateways (GCash,
   cards) are integrated in this release.
2. **Platform.** Web only — responsive for mobile browsers, but no native
   mobile application. A React Native client is planned separately.
3. **Real-time updates.** Order status refreshes on short polling intervals,
   not websockets or push notifications.
4. **3D content.** Character gestures are a curated set (greetings, nods,
   reactions); full conversational animation and free-roam movement are out
   of scope. Large 3D assets stream from cloud storage and require a stable
   internet connection.
5. **Scale.** The system is designed and tested for a single-branch cafe
   (Sibol Cafe, Pinaod, San Ildefonso, Bulacan); multi-branch inventory, delivery
   logistics, and accounting integrations are excluded.
6. **Moderation.** Community content relies on manual staff approval; no
   automated profanity or spam filtering is implemented.
