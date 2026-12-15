# AgriTrack AI — Phase 10 Learning Guide: Government Scheme & Subsidy Eligibility Directory

---

## 1. Plain-English Architecture & Data Flow

Phase 10 delivers a bilingual (`EN | मराठी`) **Government Scheme & Subsidy Eligibility Directory** without introducing paid APIs or breaking `V1`–`V10`:

1. **Seeded Bilingual Catalog & Self-Tracking Schema (`V11__govt_schemes.sql`):**
   - `govt_schemes` stores curated Central (`ALL_INDIA`) and State (`Maharashtra`) agricultural schemes (`PM-KISAN`, `PMFBY`, `PMKSY_PDMC`, `KCC_MISS`, `AGRI_INFRA_FUND`, `SMAM_MECH`, `MH_POCRA`, `MAHADBT_HORTICULTURE`) with English and Marathi titles, benefit summaries, eligibility criteria, required documents checklists, `max_land_acres` ceilings, and official portal URLs.
   - `farmer_scheme_bookmarks` tracks a farmer's personal progress (`SAVED` → `DOCUMENTS_READY` → `APPLIED` → `APPROVED`) and optional notes with a `UNIQUE (farmer_id, scheme_id)` constraint so each farmer maintains independent application tracking.
2. **Automatic Farm Eligibility Matcher (`GET /api/v1/schemes`):**
   - `GovtSchemeService` inspects the authenticated user's profile (`UserRepository`) and active/planned crops (`FarmerCropRepository` summing `areaAcres` across `PLANNED` and `GROWING` plots) whenever explicit `state` or `landAcres` query overrides are omitted.
   - Every scheme is evaluated against state scope (`ALL_INDIA` or exact case-insensitive state match) and `maxLandAcres` (`BigDecimal` comparison) to return `eligibleForFarmer` and a plain-English `eligibilityReason`, merged with the farmer's current bookmark status.
3. **Interactive Frontend Directory (`/schemes`):**
   - Added **Govt Schemes & Subsidies** inside the existing **"Agri Hub" (`कृषी माहिती`)** dropdown in `Navbar.tsx` so navigation stays compact.
   - Farmers can inspect matched subsidies, check off required documents inside `SchemeDetailsModal`, open the official portal in a new tab (`rel="noopener noreferrer"`), and save application stages (`SAVED` → `APPROVED`) via `PUT /api/v1/farmer/schemes/{schemeId}/bookmark` or delete bookmarks via `DELETE`.

```
+------------------------------------------------------------------------------+
|                        FRONTEND (Next.js App Router)                         |
|                                                                              |
|  Navbar -> "Agri Hub" dropdown -> /schemes                                   |
|  /schemes -> Matcher Bar (State, Acres, Search, Eligible Only, Categories)   |
|           -> GovtSchemeCard Grid -> SchemeDetailsModal (Checklist + Tracker) |
+---------------------------+----------------------------------+---------------+
                            | GET /api/v1/schemes              | PUT / DELETE /farmer/schemes/{id}/bookmark
                            v                                  v
+------------------------------------------------------------------------------+
|                    GovtSchemeController (/api/v1)                            |
|  - listSchemes(): @PreAuthorize("isAuthenticated()")                         |
|  - upsertBookmark() / deleteBookmark(): @PreAuthorize("hasRole('FARMER')")   |
+--------------------------------------+---------------------------------------+
                                       |
                                       v
+------------------------------------------------------------------------------+
|                         GovtSchemeService                                    |
|  - UserRepository (fallback state) + FarmerCropRepository (active/planned)   |
|  - State scope + maxLandAcres BigDecimal evaluation                          |
|  - Per-farmer FarmerSchemeBookmark merge                                     |
+--------------------------------------+---------------------------------------+
                                       |
                                       v
+------------------------------------------------------------------------------+
|                         PostgreSQL 16 (Flyway V11)                           |
|  - govt_schemes (8 bilingual EN/MR schemes)                                  |
|  - farmer_scheme_bookmarks (UNIQUE (farmer_id, scheme_id))                   |
+------------------------------------------------------------------------------+
```

---

## 2. Top 3 Core / Riskiest Files Explained Block-by-Block

### File 1: `backend/src/main/java/com/agritrack/schemes/GovtSchemeService.java`
- **Auto-Resolving Farm Context (`resolveState` & `resolveLandAcres`):**
  - If `stateOverride` is blank, `resolveState` uses the logged-in user's `state`.
  - If `landAcresOverride` is omitted (`null`), `resolveLandAcres` sums `areaAcres` only for crops in `CropStatus.PLANNED` or `CropStatus.GROWING` (for `Role.FARMER`) rather than counting historical `HARVESTED` seasons from prior years—avoiding false disqualification when a farmer tracks multiple past harvests on a 3-acre farm!
- **Eligibility Evaluation (`evaluateEligibility`):**
  - Compares `stateScope` (`ALL_INDIA` vs. farmer's state) and checks `resolvedLandAcres.compareTo(maxAcres) > 0` using `BigDecimal` so floating-point rounding never misclassifies exact boundary values like `5.00` acres on `SMAM_MECH`.
- **Strict Farmer Bookmark Isolation (`upsertBookmark` / `deleteBookmark`):**
  - Both mutations receive `farmerId` solely from `@AuthenticationPrincipal AuthenticatedUser`—never from the request body—and look up `(farmerId, schemeId)`. Non-existent `schemeId` or deleting another farmer's unowned bookmark throws `ResourceNotFoundException` (`404`).

### File 2: `backend/src/main/resources/db/migration/V11__govt_schemes.sql`
- **Bilingual Schema & Integrity Constraints:**
  - Keeps `V1`–`V10` untouched while enforcing valid categories (`INCOME_SUPPORT`, `CROP_INSURANCE`, `IRRIGATION_EQUIPMENT`, `CREDIT_LOAN`, `INFRASTRUCTURE`) and bookmark stages (`SAVED`, `DOCUMENTS_READY`, `APPLIED`, `APPROVED`) via PostgreSQL `CHECK` constraints matching JPA `@Enumerated(EnumType.STRING)`.
  - `CONSTRAINT uq_farmer_scheme_bookmark UNIQUE (farmer_id, scheme_id)` ensures database-level idempotency when updating bookmark progress, backed by `idx_farmer_scheme_bookmarks_farmer` for fast per-farmer lookup.

### File 3: `frontend/src/components/schemes/SchemeDetailsModal.tsx` & `frontend/src/app/schemes/page.tsx`
- **Pre-Filled Profile Matcher Without Clobbering User Edits:**
  - `initializedMatcherRef` in `schemes/page.tsx` populates the State dropdown and Land Acres input from the backend's resolved `farmerState` / `farmerLandAcres` on initial load, then lets the farmer test hypothetical scenarios (e.g., changing state to `"Punjab"` or acreage to `8.0`) with a debounced fetch (`300ms`).
- **Role-Aware Interactive Checklist & Tracker:**
  - `parseDocumentsChecklist` splits `documentsRequiredEn`/`documentsRequiredMr` cleanly into interactive checkboxes inside `SchemeDetailsModal`, while `userRole === "FARMER"` unlocks the 4-stage tracker buttons (`SAVED` → `DOCUMENTS_READY` → `APPLIED` → `APPROVED`) and updates the page state optimistically on `PUT` / `DELETE` without refetching the entire directory.

---

## 3. Break-It-On-Purpose Lab

**Goal:** Verify that switching acreage calculation or relaxing role enforcement breaks automated safeguards immediately.

1. Open `backend/src/main/java/com/agritrack/schemes/GovtSchemeController.java`.
2. Temporarily replace `@PreAuthorize("hasRole('FARMER')")` on `upsertBookmark(...)` with `@PreAuthorize("isAuthenticated()")`.
3. Run `GovtSchemeIntegrationTest` from `backend/`:
   ```powershell
   mvn test "-Dtest=GovtSchemeIntegrationTest"
   ```
4. **Expected Failure:** `shouldManageBookmarkLifecycleWithFarmerIsolationAndRbac` fails with an assertion error because `BUYER` and `EXPERT` receive `200 OK` instead of `403 Forbidden` when calling `PUT /api/v1/farmer/schemes/{id}/bookmark`.
5. **Restore & Re-verify:** Restore `@PreAuthorize("hasRole('FARMER')")` and re-run `mvn test` to confirm all tests pass again.

---

## 4. Explain-It-Back Interview Questions

1. **Why does `GovtSchemeService.resolveLandAcres()` sum only `PLANNED` and `GROWING` crops instead of all rows in `farmer_crops`?**
   - `farmer_crops` stores multi-season history (`HARVESTED` rows from prior Kharif/Rabi cycles). Summing harvested historical plots together with current plots would inflate a small farmer's apparent landholding above subsidy ceilings like `5.00` acres (`SMAM_MECH`). Filtering to active/planned seasons models current cultivated land accurately while still allowing explicit `landAcres` overrides.
2. **Why store bilingual columns (`title_en`/`title_mr`, `documents_required_en`/`documents_required_mr`) directly in PostgreSQL instead of calling Gemini to translate schemes at runtime?**
   - Official government scheme rules and document lists change infrequently and require 100% deterministic wording (`7/12 उतारा`, `महाडीबीटी`). Storing curated bilingual text in `govt_schemes` keeps reads sub-10ms with zero LLM token cost, zero external outage risk, and zero translation hallucination.
3. **How do you prevent Cross-Farmer IDOR when farmers save or delete scheme bookmarks?**
   - The REST endpoints accept only `{schemeId}` in the path, derive `farmerId` exclusively from the validated JWT `@AuthenticationPrincipal`, and query `findByFarmerIdAndSchemeId(farmerId, schemeId)`. A farmer can never read, modify, or delete another farmer's bookmark, and missing records return `404`.
4. **Why keep `/schemes` inside the `"Agri Hub"` navbar dropdown instead of adding another top-level link?**
   - Three roles already share top-level navigation (`My Crops`, `Buyer Offers`, `Live Mandi`, `Expert Guidance`). Grouping secondary cross-cutting tools (`/weather`, `/news`, `/schemes`) under a single `"Agri Hub"` menu keeps the header uncluttered at `1280px` and responsive on mobile viewports.

---

## 5. Free-Tier Trade-offs & 100x Scaling Note

- **Current ₹0 Free-Tier Design:**
  - Curated scheme rules live in PostgreSQL (`govt_schemes`, seeded via Flyway) evaluated synchronously in Java using simple relational queries (`findAllByActiveTrue...`) and client-side document checklist parsing—zero external API keys, zero extra memory footprint.
- **What Changes at 100x Scale:**
  1. **Normalized Rule Engine & Dynamic Eligibility:** Replace fixed `(stateScope, maxLandAcres)` columns with a structured eligibility rule table (caste/gender/farmer-category top-ups, FPO eligibility, district subsets like PoCRA's notified districts) and an admin CMS workflow for state agriculture departments to publish updates without code deployments.
  2. **Read Caching & Crop-Tag Matching:** Cache the static `govt_schemes` catalog in Caffeine/Redis (invalidated on admin updates) and match crop categories (`HORTICULTURE`, `OILSEEDS`, `COTTON`) automatically against the farmer's registered crops.
  3. **Document Vault Integration:** Upgrade the browser-only checklist into persisted encrypted document references (e.g., DigiLocker verification / S3 pre-signed URLs) for assisted CSC submissions.
