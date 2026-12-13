# AgriTrack AI — Phase 7 Study Guide: Event-Driven Notification Inbox & Mandi Price Alerts

**Phase Scope:** Phase 7A (Flyway `V7__notifications_and_price_alerts.sql`, `notifications` & `price_alerts` tables, Spring domain events + `AFTER_COMMIT` / `REQUIRES_NEW` listeners in `DomainNotificationListener` and `PriceAlertEvaluatorListener` with 24h cooldown, `/api/v1/notifications` inbox APIs, farmer-only `/api/v1/farmer/price-alerts` CRUD/toggle APIs, and `NotificationAndPriceAlertIntegrationTest`) + Phase 7B (Next.js `NotificationBell.tsx` navbar dropdown with 30s visibility-aware polling, `PriceAlertsPanel.tsx` modal & collapsible alerts strip on `/mandi`, complete `EN`/`MR` translations).

---

## 1. Plain-English Architecture & Data Flow

In Phase 7, **AgriTrack AI** adds proactive communication without tightly coupling business workflows or introducing paid message brokers:

1. **Domain Events Instead of Tangled Services:** `MarketplaceService`, `ConsultationService`, and `MandiSyncService` simply call `ApplicationEventPublisher.publishEvent(...)` inside their business transaction when something meaningful happens (new buyer offer, counter-offer, consultation request/approval/completion, or completed mandi sync).
2. **Safe Post-Commit Side Effects:** Listeners annotated with `@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)` wait until the originating database transaction commits cleanly before running. Paired with `@Transactional(propagation = Propagation.REQUIRES_NEW)`, each notification save opens its own short database transaction and catches errors gracefully so an alert failure never rolls back a farmer's crop trade or consultation.
3. **Rule-Based Price Alert Matching with 24h Cooldown:** After `MandiSyncService` commits newly fetched records, `PriceAlertEvaluatorListener` scans active `price_alerts`, matches commodity and optional `state`/`district` wildcards (`null` = any), checks `record.modalPrice >= alert.targetModalPrice`, inserts a `PRICE_ALERT` notification linking to `/mandi`, and stamps `last_triggered_at` so the same alert will not spam the farmer again within 24 hours.
4. **Polite Free-Tier Inbox UI:** Authenticated users (`FARMER`, `EXPERT`, `BUYER`) see `<NotificationBell />` in `Navbar.tsx`, which polls `GET /api/v1/notifications` only every `30s` while the browser tab is visible, marks individual items read on click before routing to `linkPath`, and supports one-click **Mark all read**. Farmers on `/mandi` can also create, pause/resume, and delete price alerts in `<PriceAlertsPanel />`.

```text
+-----------------------------------------------------------------------------+
|  Primary Business Transactions                                              |
|  - MarketplaceService (offer / counter / accept / reject / cancel)          |
|  - ConsultationService (request / cancel / approve / decline / complete)    |
|  - MandiSyncService (upserts live Agmarknet records inside Transaction)     |
+--------------------------------------+--------------------------------------+
                                       |
             ApplicationEventPublisher | (fires inside tx, waits for COMMIT)
                                       v
+-----------------------------------------------------------------------------+
|  AFTER_COMMIT + REQUIRES_NEW Listeners                                      |
|  - DomainNotificationListener   -> TRADE_OFFER, TRADE_UPDATE,               |
|                                    CONSULTATION_UPDATE                      |
|  - PriceAlertEvaluatorListener  -> scans active price_alerts (24h cooldown) |
|                                    -> PRICE_ALERT (linkPath: "/mandi")      |
+--------------------------------------+--------------------------------------+
                                       |
                                       v
+-----------------------------------------------------------------------------+
|  PostgreSQL 16 (V7: notifications + price_alerts)                           |
|  - notifications(user_id, is_read, created_at DESC)                         |
|  - price_alerts(is_active, commodity, target_modal_price, last_triggered_at)|
+--------------------------------------+--------------------------------------+
                                       |
             REST APIs (JWT + RBAC + IDOR 404 ownership checks)               |
                                       v
+-----------------------------------------------------------------------------+
|  Frontend (Next.js)                                                         |
|  - NotificationBell.tsx (30s visible-tab poll, mark read, route navigation) |
|  - PriceAlertsPanel.tsx on /mandi (FARMER modal + Pause/Resume + Delete)    |
+-----------------------------------------------------------------------------+
```

---

## 2. Top 3 Core / Riskiest Files Explained Block-by-Block

### File 1: `backend/src/main/java/com/agritrack/mandi/PriceAlertEvaluatorListener.java`
- **Block 1 — Event Listener Boundary (`onMandiSyncCompleted`, lines 39–44):** Runs only after `MandiSyncService`'s upsert transaction commits (`AFTER_COMMIT`), inside a fresh `REQUIRES_NEW` transaction. Early-returns if `event.syncedRecords()` is empty so fallback/no-op syncs do zero database queries.
- **Block 2 — Cooldown Guard & Best Match Selection (lines 52–65):** Loads `priceAlertRepository.findAllByActiveTrue()` and calculates `cooldownCutoff = now.minus(Duration.ofHours(24))`. Any alert triggered after `cooldownCutoff` is skipped. For eligible alerts, it filters `syncedRecords` via `matchesAlert(...)` and picks `.max(Comparator.comparing(AgmarknetRecord::modalPrice))` so if 10 markets spike on the same sync day, the farmer gets one clear notification quoting the highest qualifying APMC rate.
- **Block 3 — Notification Creation & Wildcard Matching (`matchesAlert`, lines 66–106):** Saves a `PRICE_ALERT` notification linking to `"/mandi"` and updates `alert.setLastTriggeredAt(now)`. In `matchesAlert`, `null` `state` or `null` `district` acts as an "Any State / Any District" wildcard, and price comparison uses `BigDecimal.compareTo(...) >= 0` to stay exact across scales.

### File 2: `backend/src/main/java/com/agritrack/common/notification/DomainNotificationListener.java`
- **Block 1 — Trade Notification Handler (`onTradeEvent`, lines 27–42):** Listens for `TradeNotificationEvent` after commit. Uses `event.type()` (`TRADE_OFFER` or `TRADE_UPDATE`), writes the notification to `event.recipientUserId()`, and wraps persistence in `try/catch` logging a warning rather than throwing back into callers.
- **Block 2 — Consultation Notification Handler (`onConsultationEvent`, lines 44–59):** Handles `ConsultationNotificationEvent` uniformly for requests, cancellations, approvals, rejections, and completion advice notes (`NotificationType.CONSULTATION_UPDATE`), routing farmers to `/farmer/consultations` and experts to `/expert`.

### File 3: `frontend/src/components/NotificationBell.tsx`
- **Block 1 — Visibility-Aware Polling & Event Bus (`useEffect`, lines 79–114):** Loads notifications immediately when mounted for an authenticated user, polls every `30_000` ms **only** when `document.visibilityState === "visible"`, refreshes on `visibilitychange` when returning to the tab, and listens for the lightweight `"agritrack:notifications-refresh"` DOM event dispatched after manual mandi syncs on `/mandi`.
- **Block 2 — Accessible Dropdown Dismissal (`useEffect`, lines 116–140):** Closes cleanly on outside `mousedown` or `Escape` key press and fetches fresh notifications whenever opened (`handleToggleDropdown`).
- **Block 3 — Optimistic Read + Route Navigation (`handleNotificationClick`, lines 149–167):** When clicking an unread notification, optimistically decrements `unreadCount` and calls `PATCH /api/v1/notifications/{id}/read` (rolling back via `loadInbox()` if the request fails), closes the menu, and navigates to `item.linkPath` via `router.push(...)`.

---

## 3. Break-It-On-Purpose Lab

**Goal:** Watch the integration test catch a broken 24-hour alert cooldown guard.

1. Open [PriceAlertEvaluatorListener.java](file:///d:/Projects/AgriTrack%20AI/backend/src/main/java/com/agritrack/mandi/PriceAlertEvaluatorListener.java) and temporarily comment out the 24-hour cooldown check inside `onMandiSyncCompleted` (lines 56–59):
   ```java
   // if (alert.getLastTriggeredAt() != null
   //         && alert.getLastTriggeredAt().isAfter(cooldownCutoff)) {
   //     continue;
   // }
   ```
2. Run just the notification integration test from `backend/`:
   ```powershell
   mvn test -Dtest=NotificationAndPriceAlertIntegrationTest
   ```
3. **What Fails & Why:** `shouldTriggerPriceAlertOnceOnMandiSyncAndRespect24HourCooldown` performs two back-to-back `POST /api/v1/mandi/sync` calls with mocked prices crossing ₹2,500/qtl and asserts `jsonPath("$.notifications", hasSize(1))`. Without lines 56–59, the second sync triggers a duplicate `PRICE_ALERT`, causing the assertion to fail immediately (`Expected: a collection with size <1>, actual size: 2`).
4. Restore lines 56–59 and re-run `mvn test -Dtest=NotificationAndPriceAlertIntegrationTest` to return to green.

---

## 4. Explain-It-Back Interview Questions

1. **Why use `@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)` + `@Transactional(propagation = Propagation.REQUIRES_NEW)` instead of calling `notificationService.createNotification(...)` directly inside `MarketplaceService`?**
   - Calling `createNotification` directly couples trade logic to notification persistence, leaks uncommitted notifications if the trade rolls back, or risks failing the whole trade if a notification write throws. `AFTER_COMMIT` ensures notifications are emitted **only** when the business transaction actually commits.
2. **What subtle Spring bug occurs if you put `@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)` on a listener *without* `Propagation.REQUIRES_NEW`?**
   - In Spring, by the time `AFTER_COMMIT` fires, the original transaction's resources have already committed and no new commit phase exists. Default `Propagation.REQUIRED` participates in the already-completed transaction synchronization, causing JPA writes to silently not flush/commit to PostgreSQL. `REQUIRES_NEW` explicitly starts and commits a fresh database transaction.
3. **Why use 30-second `visibilityState`-guarded polling in `NotificationBell.tsx` instead of WebSockets or Server-Sent Events (SSE)?**
   - Render's ₹0 free tier spins instances down on idle and limits concurrent long-lived HTTP/WebSocket sockets, while SSE holds one thread/connection open per browser tab. Stateless 30-second visible-tab polling transfers only a tiny JSON payload, pauses automatically when the tab is hidden, and survives cold starts cleanly.
4. **How does AgriTrack AI avoid alert spam without storing cooldown keys in Redis?**
   - By persisting `last_triggered_at` directly on the `price_alerts` PostgreSQL row (indexed on `(is_active, commodity)` in `V7`). Checking `lastTriggeredAt.isAfter(now.minus(24h))` gives durable, restart-safe deduplication with zero extra infrastructure.

---

## 5. Free-Tier Trade-offs & 100x Scaling Note

- **Current ₹0 Architecture Trade-off:**
  - **In-Process Events:** Fast and zero-ops on a single Spring Boot instance, with up to 30 seconds of inbox latency for passive background updates.
  - **PostgreSQL-Backed Cooldown & Inbox:** Avoids Redis/Kafka hosting costs while staying durable across Render restarts.
- **At 100x Scale:**
  1. **Transactional Outbox Pattern:** If notification volume outgrows in-process listeners or spans multiple replicas, replace direct in-memory events with an `outbox_events` table + Debezium/SQS/Kafka worker so events cannot be lost if the JVM crashes between DB commit and listener execution.
  2. **Push Delivery:** Replace 30s polling with SSE or WebSockets backed by Redis Pub/Sub (or managed WebSocket gateway + Web Push notifications for mobile farmers).
  3. **Targeted Alert Queries & Retention:** Query `price_alerts` grouped by `(commodity, state)` batches rather than loading all active alerts into JVM memory (`findAllByActiveTrue()`), and add a scheduled cleanup job archiving read notifications older than 90 days.
