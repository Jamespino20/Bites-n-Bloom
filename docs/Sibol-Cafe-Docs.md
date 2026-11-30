# Sibol Cafe: Bites & Blooms

### A Web-Based Ordering, Tracking, and 3D Showcase System
### IT Elective 1 · Batch 2 · December 2026

**Sibol Coffee & Flowers — Pinaod, San Ildefonso, Bulacan**
facebook.com/p/Sibol-Coffee-Flowers-61586361051759/

---

## Table of Contents

- [Chapter 1 — Introduction](#chapter-1--introduction)
  - [Background of the Study](#background-of-the-study)
  - [Statement of the Problem](#statement-of-the-problem)
  - [Proposed Solution](#proposed-solution)
  - [Significance of the Study](#significance-of-the-study)
- [Chapter 2 — Objectives](#chapter-2--objectives)
- [Chapter 3 — Scope and Limitations](#chapter-3--scope-and-limitations)

---

## Chapter 1 — Introduction

### Background of the Study

Sibol Cafe is a combined coffee shop and flower shop operating in Pinaod,
San Ildefonso, Bulacan. Like many small food-service businesses, it takes
orders over the counter, queues customers twice — once to order and once to
claim — and promotes daily specials and community announcements by word of
mouth and printed signage. During peak hours this manual flow causes long
lines, lost order slips, and missed upsell opportunities on bouquet and
pastry pairings.

At the same time, customers increasingly expect to browse a menu, reserve,
and pay ahead from their phones, and businesses that offer an engaging
online presence — including interactive 3D previews of their space — stand
out to first-time visitors choosing where to go.

### Statement of the Problem

1. The counter-only ordering flow forces customers through two queues
   (ordering and claiming), causing congestion during peak hours.
2. There is no system for tracking order status, so customers crowd the
   counter asking whether their orders are ready.
3. Bouquet and flower arrangements have no online catalog, limiting sales
   to walk-in customers.
4. The cafe has no digital channel for community engagement or for
   showcasing its space to first-time visitors.

### Proposed Solution

This project develops **Sibol Cafe: Bites & Blooms**, a web-based ordering
and cafe showcase system. Customers browse the full menu — dishes, drinks,
and bouquets — order ahead with cash-on-pickup payment, and claim orders
with a short claim code (with QR support) instead of queueing twice. A live
order tracker, a moderated community Freedom Wall, and role-based staff
consoles (cashier, florist, administrator) complete the operations loop. A
real-time 3D walkthrough of the cafe — from the front diorama down the
garden path, through ordering with the virtual cashier, to the critic's
corner and the community wall — gives first-time visitors a preview of the
space before they arrive.

### Significance of the Study

- **Customers** skip the second queue, track their orders live, and discover
  bouquet offerings online.
- **Cafe staff** work from a single queue dashboard with claim verification,
  menu availability controls, and sales reports instead of paper slips.
- **The business** gains an online storefront, measurable sales data, and a
  distinctive 3D showcase for marketing and class presentation.

---

## Chapter 2 — Objectives

### General Objective

To design and develop a web-based ordering, tracking, and 3D showcase
system for Sibol Cafe that shortens customer queues and digitizes daily
cafe operations.

### Specific Objectives

1. To develop a customer module where users can browse the menu by category
   (including bouquets and flowers), customize orders with sizes and add-ons
   (including bouquet arrangement fees), and place cash-on-pickup orders.
2. To implement a claim-code system (with QR support) so customers claim
   orders with a short code instead of queueing a second time, with
   single-claim enforcement and a cap of three active orders per account.
3. To provide a live order-tracking interface that updates order status from
   pending to claimed without page reloads.
4. To build role-based staff consoles: order queue and claim verification
   for cashiers, menu availability and community wall moderation, member
   management and sales reports for administrators, and a dedicated view for
   the florist role.
5. To integrate a moderated community Freedom Wall where customer notes
   appear in the 2D page and on the 3D cafe's bulletin board after staff
   approval.
6. To build an interactive 3D cafe walkthrough — exterior diorama, guided
   interior viewpoints, animated staff characters, ordering handoff to the
   2D menu, and live community notes — streamed from cloud object storage
   for fast loading.
7. To secure the system with Google sign-in, role-based access control, and
   server-side price computation so clients can never alter totals.

---

## Chapter 3 — Scope and Limitations

### Scope

1. **Ordering (2D web).** The system covers the full customer flow: menu
   browsing across eleven categories (coffee, matcha, milk-based drinks,
   refreshments, snacks, pasta, desserts, chicken wings, rice meals, birthday
   drinks, and bouquets & flowers), cart, cash-on-pickup checkout, claim
   codes with QR, and live order tracking.
2. **Staff operations.** Role-based consoles cover the order queue with
   status advancement, claim verification with double-claim protection,
   menu availability toggles, Freedom Wall moderation, member role
   management, team administration, and sales reports with an activity feed.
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

### Limitations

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
   (Sibol Cafe, Pinaod, San Ildefonso, Bulacan); multi-branch inventory,
   delivery logistics, and accounting integrations are excluded.
6. **Moderation.** Community content relies on manual staff approval; no
   automated profanity or spam filtering is implemented.

---

*Sibol Cafe · Where Growth Begins · Pinaod, San Ildefonso, Bulacan*
