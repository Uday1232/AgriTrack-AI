# AgriTrack AI — Phase 6 Study Guide: Buyer Marketplace, Trade Negotiation & ₹0 Deployment

**Phase Scope:** Phase 6A (Flyway `V6__extend_trade_requests.sql`, `TradeRequest` entity, privacy-safe harvest discovery `GET /api/v1/marketplace/listings`, farmer directory `GET /api/v1/marketplace/farmers`, `READY_STOCK` + `PRODUCTION_DEMAND` negotiation state machine, `BigDecimal` deal totals, and Testcontainers tests) + Phase 6B (Next.js `/buyer` 3-tab portal, `/farmer/requests` Buyer Offers Inbox, `backend/Dockerfile`, `render.yaml`, `.env.example`, and `README.md`).

---

## 1. Plain-English Architecture & Data Flow

In Phase 6, **AgriTrack AI** closes the agricultural value chain by letting verified **Buyers / Traders** discover crops and negotiate directly with **Farmers**, without middlemen or leakage of private farmer costs.

1. **Privacy-Filtered Discovery:** `GET /api/v1/marketplace/listings` exposes only `GROWING` and `HARVESTED` crops (`PLANNED` crops are excluded) via `MarketplaceListingResponse`, which intentionally omits farmer email, phone, `estimatedCost`, `actualCost`, and `saleRevenue`.
2. **Two Trade Modes:**
   - **`READY_STOCK`:** Tied to a specific `farmerCropId` (`GROWING` or `HARVESTED`).
   - **`PRODUCTION_DEMAND`:** A pre-production seasonal contract addressed to any `FARMER` user from `GET /api/v1/marketplace/farmers`.
3. **Two-Sided Negotiation State Machine:**
   - Buyer sends offer (`PENDING`).
   - Farmer either accepts (`ACCEPTED`, locking `agreedPricePerQuintal = offeredPricePerQuintal`), rejects (`REJECTED`), or counters (`NEGOTIATING`, setting `counterPricePerQuintal`).
   - When `NEGOTIATING`, the buyer can `ACCEPT_COUNTER` (locking `agreedPricePerQuintal = counterPricePerQuintal`) or `CANCEL`.
4. **₹0 Free-Tier Deployment:** `backend/Dockerfile` builds a multi-stage non-root Alpine JRE 21 image tuned for Render's 512MB RAM limit (`-XX:MaxRAMPercentage=75.0 -XX:+UseSerialGC`) talking to Neon/Supabase PostgreSQL, while Vercel/Netlify serves the Next.js frontend.

```text
+-----------------------------------------------------------------------------+
|  Buyer (/buyer)                             Farmer (/farmer/requests)       |
|  - Harvests | Production Demand | Requests  - Accept | Counter | Reject     |
+---------------------+-----------------------------------+-------------------+
                      |                                   |
                      v                                   v
+-----------------------------------------------------------------------------+
|                MarketplaceController (/api/v1/...)                          |
|  BUYER: /marketplace/listings | /marketplace/farmers | /buyer/requests      |
|  FARMER: /farmer/requests | /farmer/requests/{id}/decision                  |
+--------------------------------------+--------------------------------------+
                                       |
                                       v
+-----------------------------------------------------------------------------+
|                          MarketplaceService                                 |
|  - READY_STOCK validates crop != PLANNED; PRODUCTION_DEMAND checks Role     |
|  - State machine: PENDING -> ACCEPTED | NEGOTIATING -> ACCEPTED | REJECTED  |
|  - BigDecimal estimatedDealValue = quantity * activePrice                   |
+--------------------------------------+--------------------------------------+
                                       |
                                       v
+-----------------------------------------------------------------------------+
|           PostgreSQL 16 (trade_requests + farmer_crops — V1 + V6)           |
|  - chk_trade_requests_distinct_parties (buyer_id <> farmer_id)              |
|  - Render Docker (-XX:MaxRAMPercentage=75.0) <-> Neon/Supabase + Vercel     |
+-----------------------------------------------------------------------------+
```

---

## 2. Top 3 Core / Riskiest Files Explained Block-by-Block

### A. `backend/src/main/java/com/agritrack/marketplace/MarketplaceService.java`
This service enforces two-party negotiation invariants, discovery privacy, and horizontal ownership checks across buyers and farmers.

- **`listHarvestListings(...)`:** Uses JPA `Specification<FarmerCrop>` restricting results to `GROWING` and `HARVESTED` (explicitly rejecting `status == PLANNED` with `400 BadRequestException`) and maps to `MarketplaceListingResponse`, guaranteeing private farm expenses (`actualCost`, `estimatedCost`, `saleRevenue`) never cross into buyer DTOs.
- **`createTradeRequest(...)`:** Separates `READY_STOCK` (requires `farmerCropId`, verifies crop exists and isn't `PLANNED`, derives `farmerId` and default crop/variety from the crop) from `PRODUCTION_DEMAND` (requires `farmerId` with `Role.FARMER` and non-blank `cropName`), while blocking self-dealing (`buyerId.equals(farmerId)`).
- **`decideAsFarmer(...)` & `respondAsBuyer(...)`:** Enforces strict ownership (`findByIdAndFarmerId` / `findByIdAndBuyerId` returning `404`) and strict transitions (`COUNTER` allowed only when `PENDING` and with positive `counterPricePerQuintal`; `ACCEPT_COUNTER` allowed only when `NEGOTIATING`).
- **`toResponses(...)`:** Batch-loads buyer and farmer `User` records in one `findAllById` query and computes `estimatedDealValue = quantityQuintal * activePrice` (`agreed -> counter -> offered`) in `BigDecimal`.

### B. `frontend/src/app/buyer/page.tsx` & `TradeOfferModal.tsx`
The Buyer Portal consolidates harvest sourcing, contract production requests, and counter-offer negotiation into one responsive workspace.

- **Three Role-Guarded Tabs:** Bootstraps `fetchCurrentUser(token)` and redirects non-`BUYER` roles cleanly, then loads `listings`, `farmers`, and `requests` with `200ms` debounced filter syncing.
- **Dual-Mode `TradeOfferModal.tsx`:** Reuses a single validated modal for both `READY_STOCK` (pre-filling crop, variety, expected/actual yield, and harvest date from the listing) and `PRODUCTION_DEMAND` (pre-filling the farmer's primary crop specialty while letting the buyer specify any crop, quantity, target delivery date, and live `₹` deal total preview).

### C. `backend/Dockerfile` & `render.yaml`
Free-tier container deployment fails silently with `OOMKilled` (exit code 137) if JVM heap defaults aren't bounded and if build artifacts bloat the image.

- **Multi-Stage Build (`maven:3.9-eclipse-temurin-21` -> `eclipse-temurin:21-jre-alpine`):** Downloads Maven dependencies once (`dependency:go-offline`) for layer caching, builds the Spring Boot fat JAR, and copies only `app.jar` into a minimal Alpine JRE image—keeping the runtime image small and free of compilers.
- **Non-Root User & Memory Tuning:** Runs as `agritrack:agritrack` (never `root`), sets `-XX:MaxRAMPercentage=75.0 -XX:+UseSerialGC` to fit comfortably inside Render's `512 MB` free-tier container RAM, and binds `-Dserver.port=${PORT:-8080}`.

---

## 3. Break-It-On-Purpose Lab

**Goal:** Verify that invalid negotiation state transitions and horizontal IDOR attempts fail loudly in automated integration tests.

### Experiment: Allow `ACCEPT_COUNTER` on a `PENDING` Request
1. Open `backend/src/main/java/com/agritrack/marketplace/MarketplaceService.java` and temporarily remove the `if (trade.getStatus() != TradeRequestStatus.NEGOTIATING ...)` guard inside `respondAsBuyer(...)`.
2. Run the backend test suite from `backend/`:
   ```powershell
   mvn test
   ```
3. **What Fails & Why:** `MarketplaceIntegrationTest#shouldEnforceIdorInvalidTransitionsAndRoleIsolation` fails immediately because Buyer A's `PATCH /api/v1/buyer/requests/{id}/respond` with `ACCEPT_COUNTER` on a `PENDING` request returns `200 OK` (or NPE `500` on null `counterPricePerQuintal`) instead of the asserted `400 Bad Request` `ProblemDetail`.
4. **Restore:** Restore the `NEGOTIATING` guard and re-run `mvn test` to confirm `Tests run: 20, Failures: 0` passes again.

---

## 4. Explain-It-Back Interview Questions

1. **Why store `offered_price_per_quintal`, `counter_price_per_quintal`, and `agreed_price_per_quintal` as three separate columns instead of overwriting a single `price` column during negotiation?**
   - *Answer:* Keeping all three preserves an immutable audit trail of the buyer's initial bid, the farmer's counter-offer, and the final binding price once accepted—making disputes transparent and preventing silent price tampering after acceptance.

2. **Why does `MarketplaceListingResponse` omit `estimatedCost`, `actualCost`, and `saleRevenue` even though they live on the same `farmer_crops` table?**
   - *Answer:* Exposing a farmer's private input costs would give traders asymmetric leverage to lowball harvest offers. Using a dedicated projection DTO (`MarketplaceListingResponse`) guarantees sensitive financial columns are never serialized over `/api/v1/marketplace/*`.

3. **Why specify `-XX:MaxRAMPercentage=75.0 -XX:+UseSerialGC` in `backend/Dockerfile` for Render's 512MB free tier?**
   - *Answer:* By default, JVM ergonomics on small containers may allocate 25%–50% heap or spawn G1GC threads whose native/metaspace overhead pushes RSS past 512 MB under load, triggering Linux cgroup `OOMKilled`. `SerialGC` minimizes GC native overhead and `75%` caps heap cleanly while leaving headroom for Metaspace, thread stacks, and PostgreSQL buffers.

4. **How does `SecurityConfig.java` enable zero-code-change deployment to Vercel or Netlify?**
   - *Answer:* `corsConfigurationSource()` binds `allowedOrigins` from `${app.cors.allowed-origins}` (`CORS_ALLOWED_ORIGINS`), so updating an environment variable in Render immediately allows requests from the deployed Vercel/Netlify domain without rebuilding the Docker image.

---

## 5. Free-Tier Trade-offs & 100x Scaling Note

- **Free-Tier Trade-offs Made in Phase 6:**
  - **Single-Round Negotiation State Machine (`PENDING -> NEGOTIATING -> ACCEPTED`):** Cleanly handles counter-offers in one `trade_requests` row without needing a separate `trade_messages` chat table or WebSockets.
  - **Render Free-Tier Cold Starts:** Free Render web services spin down after 15 minutes of inactivity (~30–50s cold start on first wake), and `MandiSeedInitializer` keeps startup fast (`< 2s` on warm DB).
- **At 100x Scale:**
  - Add a `trade_offer_messages` audit table + Server-Sent Events / WebSockets for multi-round counter-offers and live order-book updates.
  - Introduce **database-level pagination** (`Pageable`) on `/api/v1/marketplace/listings` and `/farmers` backed by `idx_farmer_crops_discovery (state, district, crop_name, status)`, plus optimistic locking (`@Version` on `TradeRequest`) to prevent race conditions when a buyer cancels at the exact millisecond a farmer accepts.
