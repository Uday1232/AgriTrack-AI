# AgriTrack AI — Phase 4 Study Guide: AI Crop Planner, Mandi RAG & Price Forecast

**Phase Scope:** Phase 4A (Flyway `V4__extend_crop_ai_plans.sql`, light-RAG `MarketContextBuilder` grounded in `mandi_prices`, Google Gemini 2.5 Flash structured JSON `RestClient` integration, PostgreSQL plan persistence & quota protection, bilingual `EN`/`MR` deterministic fallback, and Testcontainers tests) + Phase 4B (Next.js `/farmer/crops/[id]/plan` workspace with Price Forecast & Profit card, stage-by-stage timeline, risk alerts, saved plan history switcher, and English/Marathi support).

---

## 1. Plain-English Architecture & Data Flow

In Phase 4, **AgriTrack AI** transforms a farmer's registered crop + live/historical APMC mandi rates into an actionable agronomic roadmap and harvest profit forecast in English or Marathi—without ever calling an LLM on normal page refreshes.

When a farmer opens `/farmer/crops/{id}/plan`, the frontend only reads saved records from PostgreSQL (`GET /api/v1/farmer/crops/{id}/ai-plans`). Only when the farmer explicitly clicks **Generate AI Plan** (or **Regenerate Plan** with `force=true`) does `AiCropPlanService` run a **lightweight RAG pipeline**:
1. `MarketContextBuilder` queries `mandi_prices` for the crop's recent trend in the farmer's state (falling back to national averages if state rows don't exist).
2. `GeminiClient` injects that grounded numerical summary into a `gemini-2.5-flash` request configured with `responseMimeType: "application/json"` and a strict `responseSchema`.
3. If `GEMINI_API_KEY` is blank, rate-limited (`429`), or times out, `AiCropPlanService` seamlessly switches to a deterministic bilingual (`EN` / `MR`) agronomy & market-trend generator (`generationSource = FALLBACK`) and persists the plan in `crop_ai_plans`.

```text
+-----------------------------------------------------------------------------+
|            Next.js 15 AI Crop Plan (/farmer/crops/[id]/plan)                |
|  - Page load: GET /farmer/crops/{id} + GET /ai-plans (ZERO LLM calls)       |
|  - Generate / Regenerate: POST /ai-plan?lang=EN|MR&force=false|true         |
|  - PriceForecastCard | ScheduleTimeline | RiskAlertsCard | History Switcher |
+--------------------------------------+--------------------------------------+
                                       | Bearer JWT + Crop UUID
                                       v
+-----------------------------------------------------------------------------+
|            AiCropPlanController (/api/v1/farmer/crops/{cropId})             |
|  @PreAuthorize("hasRole('FARMER')") + IDOR check (crop.farmerId == user.id) |
+--------------------------------------+--------------------------------------+
                                       |
                                       v
+-----------------------------------------------------------------------------+
|                            AiCropPlanService                                |
|  1. force=false & existing plan in lang -> return DB plan (200 OK)          |
|  2. MarketContextBuilder -> query mandi_prices (state -> national fallback) |
|  3. GeminiClient (RestClient, temp=0.2, responseSchema) -> JSON             |
|     └─ if unconfigured/429/timeout -> deterministic EN/MR FALLBACK          |
|  4. BigDecimal Revenue & Net Profit -> save to crop_ai_plans (201 Created)  |
+--------------------------------------+--------------------------------------+
                                       | JDBC + Hibernate (@JdbcTypeCode JSON)
                                       v
+-----------------------------------------------------------------------------+
|                     PostgreSQL 16 (crop_ai_plans)                           |
|  V1 + V4: typed price/profit columns, schedule_json, risk_alerts_json,      |
|  plan_json (JSONB), price_forecast_json (JSONB)                             |
+-----------------------------------------------------------------------------+
```

---

## 2. Top 3 Core / Riskiest Files Explained Block-by-Block

### A. `backend/src/main/java/com/agritrack/ai/GeminiClient.java`
External LLMs are probabilistic and can return malformed JSON, markdown fences, or inverted price bands (`min > modal`). `GeminiClient` isolates HTTP transport and enforces strict structural validation.

- **`generateCropPlan(...)`:** Sends a `POST` request to `{baseUrl}/models/{model}:generateContent` with the `x-goog-api-key` header (keeping keys out of URL query logs), `temperature = 0.2`, `responseMimeType = "application/json"`, and `buildResponseSchema()` specifying required fields and enum values (`RISING | STABLE | FALLING`).
- **`parseStructuredPlanJson(String rawJson)`:** Strips accidental markdown code fences (` ```json ... ``` `), deserializes into `GeminiStructuredPlan`, verifies required forecast and milestone arrays are non-empty, and clamps `min <= modal <= max` in `BigDecimal` (`RoundingMode.HALF_UP`) so downstream profit math never divides or subtracts invalid bounds.
- **`buildPrompt(...)`:** Injects the farmer's crop context (variety, acres, soil, irrigation, location, dates, expected yield, estimated cost) alongside `MarketContextSnapshot.summaryText()`, grounding the model in real PostgreSQL mandi numbers rather than hallucinated prices.

### B. `backend/src/main/java/com/agritrack/ai/AiCropPlanService.java`
This service enforces tenant isolation, protects free-tier Gemini quota, guarantees deterministic fallback, and computes revenue/profit accurately in `BigDecimal`.

- **`findOwnedCrop(UUID farmerId, UUID cropId)`:** Queries `farmerCropRepository.findByIdAndFarmerId(cropId, farmerId)` before every read, list, or generation call, returning `404 ResourceNotFoundException` if another farmer probes a crop ID.
- **Quota Shield (`!force` Check):** When `force=false`, `findFirstByCropIdAndFarmerIdAndLanguageOrderByGeneratedAtDesc` checks PostgreSQL first; if a plan already exists for that language, it returns `200 OK` immediately without calling `GeminiClient`.
- **Resilient Fallback (`buildDeterministicFallback`):** If `GEMINI_API_KEY` is blank or `geminiClient.generateCropPlan(...)` throws any exception (`429`, `503`, `ResourceAccessException`), it logs a warning and generates a complete 5-stage schedule, 3 risk alerts, and trend-adjusted price range in either English (`EN`) or Marathi Devanagari (`MR`) marked `generationSource = FALLBACK`.
- **Server-Side Financial Math:** Computes `estimatedRevenue = effectiveYield * predictedModalPrice` and `estimatedNetProfit = estimatedRevenue - costBaseline` in `BigDecimal` instead of trusting LLM arithmetic.

### C. `frontend/src/app/farmer/crops/[id]/plan/page.tsx`
This page orchestrates zero-LLM reads, bilingual plan generation, and in-memory history switching for the farmer.

- **Zero-LLM Initial Load (`loadCropAndHistory`):** Fetches `GET /api/v1/farmer/crops/{id}` and `GET /api/v1/farmer/crops/{id}/ai-plans` in parallel. If saved plans exist, it immediately renders the latest plan without spending AI quota.
- **Language-Aware CTA (`hasPlanInSelectedLanguage`):** Tracks whether the farmer already has a saved plan in the selected `planLanguage` (`EN` or `MR`). Switching to a language without a saved plan shows **"Generate AI Plan"** (`force=false`); switching to a language that already has a saved plan displays that plan from `history` in memory and offers **"Regenerate Plan"** (`force=true`).
- **History Switcher:** Renders saved version pills (`EN` / `मराठी` + timestamp) that update `selectedPlanId` locally with zero extra network requests.

---

## 3. Break-It-On-Purpose Lab

**Goal:** Prove that `AiCropPlanService` enforces quota protection (`force=false`), strict IDOR ownership (`404`), and graceful `FALLBACK` recovery when Gemini fails.

### Experiment: Disable the `!force` Cache Guard in `AiCropPlanService`
1. Open `backend/src/main/java/com/agritrack/ai/AiCropPlanService.java` and temporarily comment out the `if (!force)` block at the start of `generateOrGetPlan(...)`.
2. Run the backend test suite from `backend/`:
   ```powershell
   mvn test
   ```
3. **What Fails & Why:** `AiCropPlannerIntegrationTest#shouldGeneratePersistAndReuseGeminiStructuredPlanWithoutSpendingExtraQuota` immediately fails on `verify(geminiClient, times(1)).generateCropPlan(...)` because the second `POST ...?force=false` unexpectedly calls Gemini a second time instead of returning the persisted PostgreSQL plan (`200 OK`).
4. **Restore:** Uncomment the `if (!force)` check and re-run `mvn test` to confirm `Tests run: 14, Failures: 0` passes again.

---

## 4. Explain-It-Back Interview Questions

1. **Why inject `MandiPriceRepository` trends into the Gemini prompt (light RAG) instead of asking Gemini directly for current Indian mandi prices?**
   - *Answer:* LLMs have static knowledge cutoffs and hallucinate localized commodity prices. Querying `mandi_prices` first grounds the prompt in actual recent APMC min/modal/max figures and 12-day trend percentages for the farmer's state, making the forecast auditable and consistent with `/mandi`.

2. **Why compute `estimatedRevenue` and `estimatedNetProfit` in Java `BigDecimal` instead of asking Gemini to output them in JSON?**
   - *Answer:* LLMs are unreliable calculators and cannot be trusted with multiplication/subtraction over user-entered yield and cost figures. Having Gemini predict the market price band (`BigDecimal`) while `AiCropPlanService` multiplies `effectiveYield * predictedModalPrice - costBaseline` guarantees exact financial math.

3. **Why persist both `plan_json`/`price_forecast_json` (`JSONB`) and typed columns (`predicted_modal_price`, `estimated_net_profit`, `schedule_json`) in `crop_ai_plans`?**
   - *Answer:* Typed `NUMERIC` and `VARCHAR` columns enable fast SQL sorting/filtering/analytics and satisfy strict DTO validation, while preserving `V1`'s `JSONB` columns maintains schema continuity with `V1__init_schema.sql` under `ddl-auto=validate` without destructive migrations.

4. **Why does `CropAiPlanPage` separate `planLanguage` from the global UI language (`useLanguage()`)?**
   - *Answer:* A farmer browsing the UI in English may want to generate or compare a Marathi (`मराठी`) plan to share with family members on the farm (or vice versa), and switching `planLanguage` lets them view previously saved plans in either language from `history` without changing the entire navbar language.

---

## 5. Free-Tier Trade-offs & 100x Scaling Note

- **Free-Tier Trade-offs Made in Phase 4:**
  - **Synchronous `RestClient` Call on `POST /ai-plan`:** Using a 25-second read timeout with PostgreSQL persistence avoids running a separate message broker (RabbitMQ/Kafka) or background worker service on the ₹0 Render tier.
  - **Deterministic Bilingual Fallback:** When `GEMINI_API_KEY` is unconfigured or free-tier RPM/RPD limits (`429`) are hit, farmers still receive a useful, mandi-grounded English or Marathi plan (`FALLBACK`) instead of an error screen.
- **At 100x Scale:**
  - Move `POST /ai-plan` to an **asynchronous job queue** (returning `202 Accepted` with job polling/SSE) so bursts of concurrent AI generations don't tie up Tomcat HTTP threads during 5–10s LLM responses.
  - Deduplicate prompts across farmers growing the **same crop + variety + district + sowing month** using a shared regional agronomy cache, and introduce **per-user daily AI generation quotas** in PostgreSQL/Redis to protect Gemini API budgets.
