# AgriTrack AI — Phase 8 Study Guide: Trust Scores, Post-Action Ratings & Bilingual PDF Exports

**Phase Scope:** Phase 8A (Flyway `V8__trust_ratings.sql`, `Review` entity, `ReviewRepository` batch aggregates & reviewed-ID lookups, `ReviewService` & `ReviewController`, additive `averageRating` / `reviewCount` + `hasReviewedByCurrentUser` enrichment on expert & marketplace endpoints, and `TrustRatingIntegrationTest`) + Phase 8B (`TrustBadge.tsx`, `RatingModal.tsx`, zero-server-RAM `PrintableDocumentModal.tsx` with `createPortal` + `@media print` and live `EN | मराठी` toggle for Crop P&L Statements, Expert Digital Advice Notes, and Accepted Trade Agreement Summaries).

---

## 1. Plain-English Architecture & Data Flow

In Phase 8, **AgriTrack AI** builds marketplace credibility and printable farm records without adding paid PDF-generation microservices or bloating free-tier RAM:

1. **Dual-Target Reviews with Database Invariants (`V8__trust_ratings.sql`):** A single `reviews` table links either a completed consultation (`consultation_id`) **or** an accepted trade (`trade_request_id`). SQL `CHECK` constraints enforce `1..5` ratings, strict mutual exclusivity (XOR), distinct `reviewer_id <> reviewee_id`, and partial unique indexes (`WHERE consultation_id IS NOT NULL` / `WHERE trade_request_id IS NOT NULL`) guaranteeing at most one rating per participant per completed interaction.
2. **Server-Derived `revieweeId` & Batch Aggregation (`ReviewService`):** The client never chooses who receives a rating or submits raw SQL aggregates. `ReviewService.createReview(...)` verifies participation (`404` for outsiders), verifies terminal completion (`COMPLETED` / `ACCEPTED`, `400` otherwise), rejects duplicates (`409 Conflict`), derives the counterparty `revieweeId` server-side, and aggregates directory ratings with one `GROUP BY revieweeId` query (`0` N+1 loops).
3. **Zero-RAM Bilingual PDF Exports (`PrintableDocumentModal.tsx`):** Server-side PDF libraries (Puppeteer, Flying Saucer, PDFBox) either eat hundreds of MB of RAM on Render's 512MB limit or break Marathi Devanagari conjunct/ligature shaping without bundled Noto fonts. By rendering a semantic document portal directly under `document.body` and hiding `<header>`/`<main>` via `@media print`, browser print-to-PDF gives sharp, native HarfBuzz Devanagari & English layout at zero server CPU/memory cost.

```text
+-----------------------------------------------------------------------------+
|  Frontend Cards & Modals                                                    |
|  - Expert/Farmer Directories -> TrustBadge ("★ 4.5 (2)" or "New")           |
|  - COMPLETED Consultations / ACCEPTED Trades -> Rate Experience / Export PDF|
|  - CropCard (/farmer) -> Export PDF (Crop P&L Statement)                    |
|  - PrintableDocumentModal -> EN | मराठी live preview + window.print()       |
+--------------------------------------+--------------------------------------+
                                       |
             JWT + POST /reviews       |  GET /experts, /marketplace/farmers
             GET /users/{id}/trust...  |  GET /consultations, /requests
                                       v
+-----------------------------------------------------------------------------+
|  ReviewController + ReviewService + Enriched Feature Services               |
|  - Validates XOR target + COMPLETED/ACCEPTED + participant IDOR (404)       |
|  - Derives revieweeId from counterparty; enforces 409 on duplicate review   |
|  - Batch GROUP BY revieweeId + findReviewed*IdsByReviewer (no N+1 queries)  |
+--------------------------------------+--------------------------------------+
                                       |
                                       v
+-----------------------------------------------------------------------------+
|  PostgreSQL 16 (V8: reviews)                                                |
|  - chk_reviews_single_target (consultation XOR trade)                       |
|  - uq_reviews_reviewer_consultation / uq_reviews_reviewer_trade             |
+-----------------------------------------------------------------------------+
```

---

## 2. Top 3 Core / Riskiest Files Explained Block-by-Block

### File 1: `backend/src/main/resources/db/migration/V8__trust_ratings.sql`
- **Block 1 — Referential Integrity & Mutual Exclusivity (`chk_reviews_single_target`):** Stores both optional foreign keys (`consultation_id`, `trade_request_id`) on `reviews`, while the table-level `CHECK` guarantees **exactly one** is non-null. Together with `chk_reviews_distinct_parties (reviewer_id <> reviewee_id)`, invalid rows cannot sneak in even from manual SQL edits.
- **Block 2 — Partial Unique Indexes (`uq_reviews_reviewer_consultation`, `uq_reviews_reviewer_trade`):** Standard `UNIQUE (reviewer_id, consultation_id)` would treat `NULL` awkwardly or block multiple trade reviews by the same user depending on dialect semantics; PostgreSQL partial unique indexes (`WHERE consultation_id IS NOT NULL` / `WHERE trade_request_id IS NOT NULL`) isolate each domain cleanly while enforcing 1 review per participant per interaction.
- **Block 3 — Read Path Index (`idx_reviews_reviewee_created_at`):** Covers `GET /api/v1/users/{userId}/trust-summary`'s `findTop5ByRevieweeIdOrderByCreatedAtDesc` query cleanly.

### File 2: `backend/src/main/java/com/agritrack/common/review/ReviewService.java`
- **Block 1 — Defensive Target Validation (`createReview`, lines 50–86):** Enforces `(hasConsultation == hasTrade) -> BadRequestException`, verifies participant access (`findByIdAndParticipant` / buyer-or-farmer filter throwing `ResourceNotFoundException` `404`), checks terminal status (`COMPLETED` or `ACCEPTED`, throwing `400`), checks duplicates (`ResourceConflictException` -> `409 Conflict`), and derives `revieweeId` strictly from the verified entity's opposite party.
- **Block 2 — Batch Trust Aggregation (`getTrustStatsForUsers`, lines 113–129):** Runs `reviewRepository.aggregateStatsByRevieweeIds(userIds)` once per directory page instead of firing `COUNT`/`AVG` per expert or farmer card, rounding `AVG(rating)` to 1 decimal place (`RoundingMode.HALF_UP`) and falling back to `UserTrustStats.EMPTY` (`0.0`, `0`).

### File 3: `frontend/src/components/pdf/PrintableDocumentModal.tsx` (+ `globals.css`)
- **Block 1 — Portal Outside `<main>` (`createPortal(..., document.body)`):** Next.js wraps page routes inside `<header>` + `<main>`. Rendering the print modal via `createPortal` places `#agritrack-print-sheet` as a direct child of `<body>` and toggles `body.agritrack-printing`.
- **Block 2 — `@media print` Sheet Isolation (`globals.css`):** Under `@media print`, `body.agritrack-printing > header, main, footer, .agritrack-no-print { display: none !important; }` hides everything except `#agritrack-print-sheet`, while resetting `position: static` and `overflow: visible` so multi-page reports never clip.
- **Block 3 — Live Bilingual Document Preview (`dictionaries[docLang]`):** Switching `EN | मराठी` inside the preview toolbar dynamically swaps all document headings, labels, currency formatting (`formatInr`), date locales (`mr-IN` / `en-IN`), and statuses independently of the navbar setting.

---

## 3. Break-It-On-Purpose Lab

**Goal:** Watch the database partial unique index catch a duplicate review if the application-level duplicate check is bypassed.

1. Open [ReviewService.java](file:///d:/Projects/AgriTrack%20AI/backend/src/main/java/com/agritrack/common/review/ReviewService.java) and temporarily comment out the duplicate consultation check (lines 66–68):
   ```java
   // if (reviewRepository.existsByReviewerIdAndConsultationId(reviewerId, consultation.getId())) {
   //     throw new ResourceConflictException("You have already reviewed this consultation.");
   // }
   ```
2. Run the Phase 8A integration test from `backend/`:
   ```powershell
   mvn test -Dtest=TrustRatingIntegrationTest
   ```
3. **What Fails & Why:** `shouldRejectIncompleteTargetsInvalidXorAndDuplicateReviewsWithProperStatuses` submits a second `POST /api/v1/reviews` for the same consultation expecting `status().isConflict()` (`409`). Instead, PostgreSQL rejects the `INSERT` with a unique constraint violation on `uq_reviews_reviewer_consultation`, which surfaces as an unhandled `DataIntegrityViolationException` (`500`) rather than `409 Conflict`—proving both that the SQL index guards integrity at the storage layer AND why `ReviewService`'s explicit `ResourceConflictException` check is needed for a clean `409` RFC 7807 response.
4. Restore lines 66–68 and re-run `mvn test -Dtest=TrustRatingIntegrationTest` to return to `BUILD SUCCESS`.

---

## 4. Explain-It-Back Interview Questions

1. **Why not accept `revieweeId` directly in `CreateReviewRequest`?**
   - Accepting `revieweeId` from the client creates a trust manipulation / IDOR flaw where a malicious caller could attach a fake 5-star review linked to any arbitrary user ID. Deriving `revieweeId` from the opposite side of the verified `Consultation` or `TradeRequest` eliminates spoofing completely.
2. **Why add partial unique indexes in `V8__trust_ratings.sql` (`WHERE consultation_id IS NOT NULL`) instead of plain `UNIQUE (reviewer_id, consultation_id)`?**
   - PostgreSQL allows distinct NULL rows by default, and using explicit partial unique indexes documents the exact domain rule ("one review per reviewer per non-null consultation" and "one per non-null trade"), keeps each index smaller by skipping unrelated NULL rows, and protects against concurrent double-click race conditions.
3. **How does `ConsultationService` / `MarketplaceService` avoid N+1 database queries when setting `hasReviewedByCurrentUser` and directory `averageRating`?**
   - Both directory endpoints issue one batch `GROUP BY r.revieweeId` aggregate query across all returned user IDs, and both list endpoints collect the page's consultation/trade IDs into a single `IN (...)` query (`findReviewedConsultationIdsByReviewer` / `findReviewedTradeRequestIdsByReviewer`) returning a `Set<UUID>` for $O(1)$ lookup per card.
4. **Why generate bilingual PDFs client-side with `@media print` + `createPortal` instead of rendering PDFs in Spring Boot on Render?**
   - Headless Chromium or heavy Java PDF renderers consume 200–400MB of RAM (risking OOM kills on Render's 512MB free container) and require bundling custom Devanagari `.ttf` fonts for Marathi conjunct shaping. Native browser `window.print()` costs zero server RAM, leverages OS Indic text shaping automatically, and works offline once loaded.

---

## 5. Free-Tier Trade-offs & 100x Scaling Note

- **Current ₹0 Architecture Trade-off:**
  - **On-Demand `GROUP BY` Aggregation:** Fast and always consistent at low-to-medium directory sizes without denormalization drift.
  - **Browser Print-to-PDF:** Zero server cost and instant Marathi rendering, though output layout depends on the user saving via their browser's print dialog rather than downloading a signed server binary.
- **At 100x Scale:**
  1. **Materialized Trust Counters:** Add cached `average_rating` and `review_count` summary columns on `expert_profiles` / user profiles updated asynchronously via domain events (`ReviewSubmittedEvent` `AFTER_COMMIT`) so sorted directory queries (`ORDER BY average_rating DESC`) avoid scanning `reviews`.
  2. **Signed Archival PDFs:** If automated WhatsApp/email invoices or legally tamper-evident receipts are later needed, run a lightweight async worker (e.g., Chromium/WeasyPrint in a separate queue worker with embedded Noto Sans Devanagari) storing archival PDFs in S3/R2.
