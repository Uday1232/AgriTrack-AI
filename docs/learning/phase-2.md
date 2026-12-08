# AgriTrack AI — Phase 2 Study Guide: Farmer Crop Lifecycle, Profit History & Bilingual Portal

**Phase Scope:** Phase 2A (Spring Boot `com.agritrack.farmer` CRUD, forward-only `PLANNED -> GROWING -> HARVESTED` state machine, IDOR-safe ownership scoping, `BigDecimal` profit aggregation, and Testcontainers integration tests) + Phase 2B (Next.js role-guarded `/farmer` dashboard with KPI cards, status filter tabs, Add/Edit & Harvest modals, and full English/Marathi `EN | MR` support).

---

## 1. Plain-English Architecture & Data Flow

Phase 2 turns the authenticated `/farmer` shell from Phase 1 into a full-stack crop lifecycle ledger. Farmers register upcoming seasons (`PLANNED`), advance active plots to `GROWING`, and record final harvest metrics (`actualHarvestDate`, `actualYieldQuintal`, `actualCost`, `saleRevenue`) when transitioning to `HARVESTED`.

Two design rules protect financial accuracy and tenant isolation:
1. **Server-Computed Ownership & Profit:** The frontend never sends a `farmerId` query parameter or a `netProfit` figure. The backend extracts `user.getId()` from the verified JWT (`@AuthenticationPrincipal AuthenticatedUser`), scopes every SQL query by `(id, farmer_id)`, and computes `BigDecimal` net profit/loss (`saleRevenue - actualCost`) server-side.
2. **Forward-Only Lifecycle State Machine:** `CropStatus.canTransitionTo(target)` enforces `PLANNED -> GROWING -> HARVESTED` (or direct `PLANNED -> HARVESTED`). Backward or no-op transitions throw `BadRequestException`, which `GlobalExceptionHandler` turns into an RFC 7807 `400 Bad Request` `ProblemDetail`.

```text
+-----------------------------------------------------------------------------+
|                    Next.js 15 Farmer Portal (/farmer)                       |
|  - Auth & Role Guard (fetchCurrentUser -> role === 'FARMER')                |
|  - 4 KPI Cards (Active Crops | Area Acres | Harvested | Net Profit/Loss ₹)  |
|  - Filter Tabs (ALL | PLANNED | GROWING | HARVESTED)                        |
|  - CropFormModal (Add/Edit) + HarvestModal (Record Harvest) + CropCard      |
+--------------------------------------+--------------------------------------+
                                       | JSON + Authorization: Bearer <JWT>
                                       v
+-----------------------------------------------------------------------------+
|                 FarmerCropController (/api/v1/farmer/crops)                 |
|  @PreAuthorize("hasRole('FARMER')")  --> rejects EXPERT / BUYER with 403    |
|  POST /  |  GET ?status=  |  GET /{id}  |  PUT /{id}  |  PATCH /{id}/status |
|  DELETE /{id} (204 No Content)                                              |
+--------------------------------------+--------------------------------------+
                                       | user.getId() from JWT principal
                                       v
+-----------------------------------------------------------------------------+
|                           FarmerCropService                                 |
|  - findByIdAndFarmerId(cropId, farmerId) -> missing/other farmer => 404     |
|  - CropStatus.canTransitionTo(target)    -> backward/same status => 400     |
|  - computeSummary(allFarmerCrops)        -> BigDecimal totals & profit/loss |
+--------------------------------------+--------------------------------------+
                                       | Spring Data JPA (Hibernate validate)
                                       v
+-----------------------------------------------------------------------------+
|                        PostgreSQL 16 (farmer_crops)                         |
|  V1__init_schema.sql + V2__add_crop_history_fields.sql (estimated_cost,     |
|  idx_farmer_crops_farmer_status, idx_farmer_crops_farmer_created)           |
+-----------------------------------------------------------------------------+
```

---

## 2. Top 3 Core / Riskiest Files Explained Block-by-Block

### A. `backend/src/main/java/com/agritrack/farmer/FarmerCropService.java`
This service owns every business invariant—tenant isolation (IDOR), state transitions, and currency arithmetic. A single bug here could leak another farmer's crop or corrupt financial totals.

- **`createCrop(UUID farmerId, CreateCropRequest request)`:** Loads the authenticated farmer from `UserRepository` so `resolveLocationField` can fall back to `farmer.getState()` / `farmer.getDistrict()` when optional location fields are omitted. Always initializes `status = CropStatus.PLANNED` and sets `farmerId` from the JWT principal—never from request JSON.
- **`listCrops(UUID farmerId, CropStatus statusFilter)`:** Fetches `allCrops` (`findAllByFarmerIdOrderByCreatedAtDesc`) to compute the farmer's overall `FarmerCropSummaryResponse` across all seasons, then returns either `allCrops` or `findAllByFarmerIdAndStatusOrderByCreatedAtDesc(farmerId, statusFilter)` for the `crops` list. This keeps the 4 top KPI cards accurate even when the user switches between `Planned`, `Growing`, and `Harvested` filter tabs.
- **`findOwnedCrop(UUID farmerId, UUID cropId)`:** Queries `findByIdAndFarmerId(cropId, farmerId)` and throws `ResourceNotFoundException` (`404`) if absent. Returning `404` instead of `403` prevents an attacker from probing whether another farmer's UUID exists.
- **`updateCropStatus(...)`:** Calls `currentStatus.canTransitionTo(targetStatus)` and throws `BadRequestException` (`400`) on backward or duplicate transitions. When reaching `HARVESTED`, it defaults `actualHarvestDate` to `LocalDate.now()` if omitted and persists optional harvest metrics (`actualYieldQuintal`, `actualCost`, `saleRevenue`, `notes`).
- **`computeSummary(List<FarmerCrop> crops)`:** Uses `BigDecimal` initialized to `0.00` (`RoundingMode.HALF_UP`) to avoid binary floating-point drift when summing `areaAcres`, `actualCost`, `saleRevenue`, and computing `netProfitLoss = totalRevenue.subtract(totalCost)`.

### B. `backend/src/main/java/com/agritrack/farmer/FarmerCropController.java`
This controller is the HTTP boundary between Next.js and `FarmerCropService`.

- **Class-Level `@PreAuthorize("hasRole('FARMER')")`:** Enforces role isolation across all 6 endpoints so `EXPERT` and `BUYER` tokens are rejected with `403 Forbidden` before any service method executes.
- **`@AuthenticationPrincipal AuthenticatedUser user`:** Injects the authenticated user ID directly from `SecurityContextHolder` (populated by `JwtAuthenticationFilter`), eliminating `farmerId` path/body parameters.
- **`@RequestParam(required = false) CropStatus status`:** Allows Spring MVC to bind optional `?status=GROWING` queries to the `CropStatus` enum. Combined with the `MethodArgumentTypeMismatchException` handler in `GlobalExceptionHandler`, invalid enum query strings return a clean `400 ProblemDetail` instead of `500`.
- **`@ResponseStatus(HttpStatus.CREATED)` & `HttpStatus.NO_CONTENT`:** Uses standard REST semantics (`201` on create, `204` on delete—which `frontend/src/lib/api.ts` explicitly handles before calling `response.json()`).

### C. `frontend/src/app/farmer/page.tsx`
This client page coordinates auth verification, filter state, KPI rendering, and optimistic-free server synchronization for the Farmer Portal.

- **Auth & Role Guard (`useEffect`):** Verifies the `localStorage` JWT via `fetchCurrentUser(token)`. Unauthenticated or expired sessions redirect to `/login`; authenticated `EXPERT` or `BUYER` users are redirected to their own role home (`/expert` or `/buyer`). An `initializedLanguageRef` ensures `setLanguage(me.preferredLanguage)` runs only on initial load so manual `MR | EN` navbar toggles aren't overwritten.
- **Filter-Driven Data Fetch (`loadCrops`):** Whenever `filter` (`ALL | PLANNED | GROWING | HARVESTED`) changes or a crop is created/updated/harvested/deleted, `loadCrops` calls `fetchFarmerCrops(token, statusParam)` so both the `crops` grid and the 4 KPI cards (`summary`) stay strictly synchronized with PostgreSQL.
- **Modal Coordination (`CropFormModal` & `HarvestModal`):** Separates full crop editing (`PUT /api/v1/farmer/crops/{id}`) from fast field-level harvest completion (`PATCH /api/v1/farmer/crops/{id}/status`), keeping the mobile UI uncluttered while honoring backend validation rules.

---

## 3. Break-It-On-Purpose Lab

**Goal:** Verify that cross-farmer IDOR protection and forward-only status guards fail loudly in automated integration tests.

### Experiment: Remove Ownership Scoping in `FarmerCropService.findOwnedCrop`
1. Open `backend/src/main/java/com/agritrack/farmer/FarmerCropService.java` and temporarily change `findOwnedCrop` from:
   ```java
   return farmerCropRepository.findByIdAndFarmerId(cropId, farmerId)
           .orElseThrow(() -> new ResourceNotFoundException("Crop not found."));
   ```
   to `farmerCropRepository.findById(cropId)` (ignoring `farmerId`).
2. Run the backend test suite from `backend/`:
   ```powershell
   mvn test
   ```
3. **What Fails & Why:** `FarmerCropIntegrationTest#shouldPreventCrossFarmerIdorAndEnforceRoleIsolation` immediately fails because Farmer B's `GET /api/v1/farmer/crops/{farmerACropId}` returns `200 OK` instead of the asserted `404 Not Found` (allowing horizontal privilege escalation / IDOR).
4. **Restore:** Revert `findOwnedCrop` to `findByIdAndFarmerId(cropId, farmerId)` and re-run `mvn test` to confirm `Tests run: 7, Failures: 0` passes again.

*(Bonus experiment: Change `CropStatus.HARVESTED` case in `CropStatus.canTransitionTo` to `return true;` and run `mvn test`—`shouldRejectBackwardOrInvalidStatusTransitionsWithBadRequest` fails expecting `400 Bad Request`.)*

---

## 4. Explain-It-Back Interview Questions

1. **Why return `404 Not Found` instead of `403 Forbidden` when Farmer B requests Farmer A's crop UUID?**
   - *Answer:* Returning `403` confirms to an attacker that the resource UUID exists in the database (information disclosure). Scoping the lookup with `WHERE id = ? AND farmer_id = ?` (`findByIdAndFarmerId`) and returning `404` hides both existence and ownership while keeping the query a single indexed database call.

2. **Why does `FarmerCrop` use `BigDecimal` for `areaAcres`, `actualCost`, and `saleRevenue` instead of `double`?**
   - *Answer:* Binary floating-point types (`double`/`float`) cannot represent base-10 decimals like `0.10` or `190.50` exactly, causing rounding errors in financial sums and failing exact `NUMERIC(12, 2)` equality checks. `BigDecimal` preserves exact base-10 precision end-to-end with PostgreSQL `NUMERIC`.

3. **Why does `GET /api/v1/farmer/crops?status=HARVESTED` still compute `summary` across all of the farmer's crops instead of only the filtered rows?**
   - *Answer:* The top KPI cards ("Active Crops", "Cultivated Area", "Harvested Seasons", "Net Profit/Loss") represent the farmer's overall farm dashboard, whereas the tabs filter the crop list below. Computing `summary` from `findAllByFarmerIdOrderByCreatedAtDesc` keeps the KPIs stable when switching tabs without requiring a second HTTP request from the frontend.

4. **Why did `frontend/src/lib/api.ts` need special handling for `response.status === 204`?**
   - *Answer:* `DELETE /api/v1/farmer/crops/{id}` returns `204 No Content` with an empty response body. Calling `await response.json()` unconditionally on an empty `204` body throws a `SyntaxError` in the browser even though the deletion succeeded on the server.

---

## 5. Free-Tier Trade-offs & 100x Scaling Note

- **Free-Tier Trade-offs Made in Phase 2:**
  - **In-Memory Summary Aggregation in Java:** `computeSummary` iterates over `allCrops` in `FarmerCropService` rather than running a separate `SELECT COUNT/SUM` SQL aggregate query. For a typical farmer with `< 50` crop records across seasons, a single indexed `SELECT` (`idx_farmer_crops_farmer_created`) takes `< 2 ms` and halves database round-trips.
  - **Client-Side Re-fetch After Mutations:** After creating, editing, transitioning, or deleting a crop, the frontend re-fetches `GET /api/v1/farmer/crops` so server-calculated `netProfit` and KPI totals stay authoritative without duplicating complex summary state in React.
- **At 100x Scale:**
  - Add pagination (`Pageable` / cursor pagination on `(created_at DESC, id DESC)`) to `GET /api/v1/farmer/crops` and compute `FarmerCropSummaryResponse` via a single PostgreSQL `SUM(...) FILTER (WHERE status = ...)` aggregate query so large commercial farms with thousands of seasonal records never load all rows into JVM memory.
  - Introduce a `crop_seasons` / `crop_expenses` child table if farmers start tracking itemized daily input receipts (fertilizer, labor, transport) instead of a single `input_cost_inr` figure per crop.
