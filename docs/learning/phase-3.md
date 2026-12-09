# AgriTrack AI — Phase 3 Study Guide: All-India Live Mandi Prices, Caffeine Cache & Explorer UI

**Phase Scope:** Phase 3A (Flyway `V3__mandi_prices_sync_support.sql`, Spring `RestClient` Agmarknet client, Caffeine in-memory caching, `@Scheduled` + cooldown-protected sync with PostgreSQL `ON CONFLICT` upserts, idempotent All-India 12-day seeder, and Testcontainers integration tests) + Phase 3B (Next.js `/mandi` Live Mandi Explorer with dependent State/District filters, Market Snapshot KPIs, SVG 12-day price trend strip, desktop table + mobile cards, and English/Marathi translations).

---

## 1. Plain-English Architecture & Data Flow

In Phase 3, **AgriTrack AI** gives farmers, experts, and buyers live visibility into agricultural wholesale market (APMC) rates across India without paying for Redis or crashing when government APIs rate-limit or go offline.

Reads flow through a **Cache-Aside (Caffeine) -> PostgreSQL 16** pipeline: repeated filter queries, dropdown lists, and 12-day trend aggregations are served directly from JVM memory (30-minute TTL, max 500 entries). Writes flow through **AgmarknetClient -> MandiSyncService -> PostgreSQL `ON CONFLICT DO UPDATE`**, after which all three mandi caches are cleared so the next read immediately reflects fresh market rates. If `DATA_GOV_API_KEY` is blank or `api.data.gov.in` times out, the backend logs a warning and continues serving seeded or previously synced database rows.

```text
+-----------------------------------------------------------------------------+
|                Next.js 15 Live Mandi Explorer (/mandi)                      |
|  - Accessible to FARMER, EXPERT & BUYER (Navbar + /farmer quick-access)     |
|  - State -> dependent District -> Commodity -> Search -> Page               |
|  - 4 Market Snapshot KPIs | 12-Day SVG Trend Strip | Desktop Table/Mobile   |
+--------------------------------------+--------------------------------------+
                                       | Bearer JWT + Query Params / POST /sync
                                       v
+-----------------------------------------------------------------------------+
|                   MandiController (/api/v1/mandi/*)                         |
|  GET /prices   |   GET /filters   |   GET /trends   |   POST /sync          |
+-----------------+----------------------------------------+------------------+
                  | @Cacheable (30m TTL, max 500)          | Cooldown Guard
                  v                                        v
+-----------------------------------+    +------------------------------------+
|   MandiService + CaffeineCache    |    |        MandiSyncService            |
|  - mandiPrices | mandiFilters     |    |  - @Scheduled (cron, off in test)  |
|  - mandiTrends (recordStats)      |<---|  - evictAllMandiCaches()           |
+-----------------+-----------------+    +-----------------+------------------+
                  | Cache miss                             | RestClient (5s/10s)
                  v                                        v
+-----------------------------------+    +------------------------------------+
| PostgreSQL 16 (mandi_prices)      |    | data.gov.in Agmarknet API          |
| - uq_mandi_prices_natural_key     |    | - Validates 0 <= min <= modal <=   |
| - MandiSeedInitializer (12 days)  |    |   max and dd/MM/yyyy arrival dates |
+-----------------------------------+    +------------------------------------+
```

---

## 2. Top 3 Core / Riskiest Files Explained Block-by-Block

### A. `backend/src/main/java/com/agritrack/mandi/MandiSyncService.java`
This service coordinates scheduled and manual syncs, prevents upstream abuse, manages transaction boundaries around HTTP I/O, and keeps Caffeine caches consistent with PostgreSQL.

- **Cooldown Protection (`AtomicReference<Instant> lastSyncAttempt`):** Before calling `api.data.gov.in`, manual syncs check whether `cooldown-seconds` (default `60s`) has elapsed. Repeated clicks on **"Refresh Rates"** return `COOLDOWN_ACTIVE` immediately instead of exhausting free-tier API quotas.
- **No Long-Held DB Connections (`TransactionTemplate`):** `agmarknetClient.fetchLivePrices(...)` runs *outside* any database transaction. Only after valid records are parsed does `transactionTemplate.executeWithoutResult(...)` open a short PostgreSQL transaction for the `upsertPrice(...)` loop—preventing slow external HTTP calls from exhausting HikariCP connections.
- **Fail-Safe Degradation:** Missing `DATA_GOV_API_KEY` returns `FALLBACK_NO_API_KEY`; network timeouts or HTTP errors are caught, logged as warnings, and return `FALLBACK_API_ERROR` with HTTP `200` and existing `SEED`/`LIVE` data preserved.
- **Explicit Cache Eviction (`evictAllMandiCaches`):** Clears `mandiPrices`, `mandiFilters`, and `mandiTrends` only after new records are committed so stale rates never linger in memory.

### B. `backend/src/main/java/com/agritrack/mandi/MandiService.java`
This service handles dynamic multi-filter queries, accurate full-dataset summary stats, and Caffeine caching without triggering PostgreSQL untyped-null parameter errors.

- **`buildFilterSpecification(...)`:** Uses JPA `Specification<MandiPrice>` so optional filters (`state`, `district`, `commodity`, `search`) add SQL `WHERE` predicates only when non-null. This avoids PostgreSQL's `(:param IS NULL OR ...)` type-inference failure and lets `search` match across `commodity`, `marketName`, `district`, `state`, and `variety`.
- **`computeSummaryStats(Specification<MandiPrice> spec)`:** Computes `avgModalPrice`, `highestMarket`, and `lowestMarket` across *all* matching filtered rows using JPA `CriteriaBuilder.avg(...)` and top-1 sorted queries—so KPI cards show the true market extremes even when viewing page 1 of a multi-page result.
- **Canonical `@Cacheable` Keys:** Combines normalized query fields + `page` + `size` (`mandiPrices`), state key (`mandiFilters`), and `commodity|state` (`mandiTrends`), backed by `MandiConfig`'s 30-minute, 500-entry `CaffeineCacheManager`.

### C. `frontend/src/app/mandi/page.tsx`
This client page wires authentication, dependent dropdowns, debounced search, SVG trend charting, and manual sync feedback into one mobile-first workspace.

- **Dependent Location Fetching (`loadFilters`):** Whenever `selectedState` changes, `selectedDistrict` resets to `""` and `fetchMandiFilters(token, selectedState)` reloads only districts belonging to that state.
- **Debounced Keyword Search:** A `250ms` `setTimeout` translates `searchText` into `debouncedSearch` and resets `page` to `0`, avoiding redundant API calls while typing.
- **Contextual Trend Strip (`loadTrends`):** Automatically fetches 12-day daily average modal rates for `selectedCommodity || "Onion"` (scoped by `selectedState` if chosen) and passes them to `MandiTrendChart.tsx` for zero-dependency SVG rendering.

---

## 3. Break-It-On-Purpose Lab

**Goal:** Prove that PostgreSQL's natural-key upsert index (`V3__mandi_prices_sync_support.sql`) prevents duplicate rows and that Caffeine cache eviction updates stale reads after a sync.

### Experiment: Remove `evictAllMandiCaches()` from `MandiSyncService`
1. Open `backend/src/main/java/com/agritrack/mandi/MandiSyncService.java` and comment out the `evictAllMandiCaches();` line inside `syncPrices(...)`.
2. Run the backend test suite from `backend/`:
   ```powershell
   mvn test
   ```
3. **What Fails & Why:** `MandiPricesIntegrationTest#shouldParseAndUpsertLiveAgmarknetRecordsWithoutDuplicatesAndEvictCache` fails immediately on `assertThat(nativeCache.estimatedSize()).isZero()`, and subsequent cached `GET /api/v1/mandi/prices` calls would keep serving stale `SEED` prices instead of the newly synced `LIVE` modal rate (`2750.00`).
4. **Restore:** Uncomment `evictAllMandiCaches();` and re-run `mvn test` to confirm `Tests run: 11, Failures: 0` passes again.

*(Bonus experiment: Replace `upsertPrice(...)` in `MandiSyncService` with `mandiPriceRepository.save(...)` and re-run `mvn test`. PostgreSQL's `uq_mandi_prices_natural_key` unique index immediately rejects the second sync with a `DataIntegrityViolationException` instead of silently creating duplicate rows.)*

---

## 4. Explain-It-Back Interview Questions

1. **Why did `V3__mandi_prices_sync_support.sql` use `COALESCE(LOWER(variety), '')` inside the unique index instead of a plain `UNIQUE (state, district, market_name, commodity, variety, arrival_date)` constraint?**
   - *Answer:* In SQL standard / PostgreSQL, `NULL != NULL` in unique indexes, so two records with `variety = NULL` for the same market, commodity, and date would both be inserted as duplicates. Normalizing `COALESCE(LOWER(variety), '')` and lowercasing text columns guarantees true case-insensitive, null-safe idempotency for `ON CONFLICT DO UPDATE`.

2. **Why wrap only the database upsert loop in `TransactionTemplate` instead of putting `@Transactional` on `MandiSyncService.syncPrices(...)`?**
   - *Answer:* Putting `@Transactional` on the outer method holds a PostgreSQL connection from HikariCP idle for up to 10–15 seconds while waiting on `api.data.gov.in` HTTP I/O, starving other requests under concurrency. `TransactionTemplate` keeps the transaction strictly around the fast local upsert batch after the HTTP response arrives.

3. **Why use `Caffeine` in-memory caching instead of Redis on a ₹0 free-tier single-instance deployment?**
   - *Answer:* Redis adds an external network hop, separate memory limits, and hosting cost/sleep issues on free tiers. Caffeine runs inside the Spring Boot JVM with sub-millisecond reads, bounded memory (`maximumSize(500)`), automatic 30-minute expiration, and built-in hit/miss stats—ideal for a single Render container.

4. **Why does `MandiController` normalize empty strings (`""`) to `null` before calling `MandiService`?**
   - *Answer:* Two reasons: (1) `@Cacheable` builds cache keys from method arguments, so normalizing `""` and `"  "` to `null` prevents duplicate cache entries for identical queries; and (2) `MandiService`'s JPA `Specification` only attaches SQL predicates when an argument is non-null.

---

## 5. Free-Tier Trade-offs & 100x Scaling Note

- **Free-Tier Trade-offs Made in Phase 3:**
  - **Single-Node In-Memory Caffeine Cache:** Cache eviction (`evictAllMandiCaches()`) clears memory inside the single Spring Boot JVM, avoiding Redis hosting fees.
  - **Realistic 12-Day Seed Fallback:** `MandiSeedInitializer` populates 228 records across major Indian states when `mandi_prices` is empty so the explorer and Phase 4 AI price forecasts work offline or without a `data.gov.in` key.
- **At 100x Scale:**
  - Replace local Caffeine eviction with a **distributed Redis cache** (or Redis Pub/Sub cache invalidation broadcast) when scaling horizontally to multiple backend replicas, so a scheduled sync on Node A invalidates cached pages on Node B.
  - Partition `mandi_prices` by `arrival_date` (e.g., monthly PostgreSQL range partitions) and use **keyset/cursor pagination** instead of offset pagination as historical records grow into millions of rows.
  - Offload `Agmarknet` ingestion to a dedicated scheduled worker or queue with per-state incremental checkpoints (`offset` + `filters[arrival_date]`).
