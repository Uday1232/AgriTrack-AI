# AgriTrack AI — Phase 5 Study Guide: Expert Portal, Consultations & Browser Video Calling

**Phase Scope:** Phase 5A (Flyway `V5__extend_expert_and_consultations.sql`, `ExpertProfile` & `Consultation` entities, expert directory search, farmer booking with crop-ownership validation, expert approve/reject/complete state machine, `128-bit SecureRandom` Jitsi room IDs, participant-guarded `/room` access, and Testcontainers integration tests) + Phase 5B (Next.js `/expert` portal, `/farmer/consultations` directory & booking UI, `/consultations/[id]/call` Jitsi iframe room with crop context & in-call advice completion, and full English/Marathi translations).

---

## 1. Plain-English Architecture & Data Flow

In Phase 5, **AgriTrack AI** connects farmers directly with verified agricultural specialists for zero-cost browser-to-browser video consultations—without exposing meeting rooms to unauthorized users or running any media server infrastructure.

1. **Expert Onboarding & Discovery:** An `EXPERT` user publishes their credentials, specialization, languages, and time slots via `PUT /api/v1/expert/profile`. Farmers browse accepting specialists at `/farmer/consultations` (`GET /api/v1/experts`).
2. **Context-Rich Request (`REQUESTED`):** When a farmer requests guidance (`POST /api/v1/farmer/consultations`), the backend verifies both that the target user has `Role.EXPERT` and that any attached `farmerCropId` belongs to the logged-in farmer. No `videoRoomId` exists yet.
3. **Approval & Secret Room Minting (`APPROVED`):** When the assigned expert approves (`PATCH /api/v1/expert/consultations/{id}/decision`), `ConsultationService` generates a 128-bit cryptographically random room ID (`"agritrack-" + 32 hex chars`) and records `scheduledTime`.
4. **Participant-Only Video & Digital Advice (`COMPLETED`):** Only the assigned farmer and expert can query `GET /api/v1/consultations/{id}/room` while `status == APPROVED`. After the Jitsi Meet session, the expert saves `adviceNotes` and `recommendedActions` (`PATCH .../complete`), transitioning the status to `COMPLETED` and hiding `videoRoomId` from further room joins.

```text
+-----------------------------------------------------------------------------+
|  Farmer (/farmer/consultations)         Expert (/expert)                    |
|  - Browse Experts & Book + Crop         - Manage Profile & Availability     |
|  - Track Status & Cancel REQUESTED      - Approve/Reject & Save Advice      |
+--------------------+-----------------------------------+--------------------+
                     |                                   |
                     |  Both join /consultations/[id]/call (Jitsi IFrame)
                     v                                   v
+-----------------------------------------------------------------------------+
|        ConsultationController & ExpertProfileController (/api/v1/...)       |
|  - @PreAuthorize role gates (FARMER | EXPERT | directory for all roles)     |
|  - GET /consultations/{id}/room -> findByIdAndParticipant + status=APPROVED |
+--------------------------------------+--------------------------------------+
                                       |
                                       v
+-----------------------------------------------------------------------------+
|                ConsultationService & ExpertProfileService                   |
|  - Crop IDOR guard: findByIdAndFarmerId(farmerCropId, farmerId) -> 404      |
|  - Expert guard: findByIdAndExpertId(consultationId, expertId) -> 404       |
|  - Room ID: "agritrack-" + 128-bit SecureRandom hex (only on APPROVED)      |
+--------------------------------------+--------------------------------------+
                                       |
                                       v
+-----------------------------------------------------------------------------+
|         PostgreSQL 16 (expert_profiles & consultations — V1 + V5)           |
|  - consultations_status_check: REQUESTED|APPROVED|COMPLETED|REJECTED|CANCEL |
|  - chk_consultations_distinct_parties (farmer_id <> expert_id)              |
+-----------------------------------------------------------------------------+
```

---

## 2. Top 3 Core / Riskiest Files Explained Block-by-Block

### A. `backend/src/main/java/com/agritrack/expert/ConsultationService.java`
This service coordinates a multi-party workflow across two roles (`FARMER` and `EXPERT`) plus a shared `/room` endpoint—making horizontal privilege escalation (IDOR) and invalid state transitions the primary risks.

- **`createConsultation(...)`:** Validates that `expertId` belongs to an active user with `Role.EXPERT` (`404` otherwise) and—if `farmerCropId` is provided—queries `farmerCropRepository.findByIdAndFarmerId(farmerCropId, farmerId)` (`404` otherwise) so a farmer cannot attach someone else's crop details to a consultation.
- **`decideConsultation(...)`:** Uses `findByIdAndExpertId(consultationId, expertId)` (`404` for any other expert), requires `status == REQUESTED` (`400` otherwise), and accepts only `APPROVED` or `REJECTED`. Only on `APPROVED` does `generateSecureRoomId()` mint a `128-bit SecureRandom` hex token (`"agritrack-" + 32 hex chars`).
- **`getVideoRoomAccess(...)`:** Uses `findByIdAndParticipant(consultationId, userId)` (`404` if caller is neither `farmerId` nor `expertId`) and strictly requires `status == APPROVED && videoRoomId != null` (`400` after `COMPLETED`, `REJECTED`, or `CANCELLED`).
- **`toResponses(List<Consultation>)`:** Batch-loads `User`, `ExpertProfile`, and `FarmerCrop` records into `Map<UUID, ...>` lookups and masks `videoRoomId` to `null` whenever `status != APPROVED`.

### B. `backend/src/main/resources/db/migration/V5__extend_expert_and_consultations.sql`
Modifying enum constraints in a live Flyway migration requires precision so existing `V1` foreign keys and `ddl-auto=validate` stay intact.

- **Constraint Evolution:** `V1__init_schema.sql` defined `status` with `CHECK (status IN ('REQUESTED', 'SCHEDULED', 'COMPLETED', 'CANCELLED'))`. `V5` safely drops `consultations_status_check` (`DROP CONSTRAINT IF EXISTS`) and recreates it with `('REQUESTED', 'APPROVED', 'COMPLETED', 'REJECTED', 'CANCELLED')` to match `ConsultationStatus`.
- **Availability & Advice Columns:** Adds `available_slots_json` and `is_accepting_requests` (`BOOLEAN NOT NULL DEFAULT TRUE`) on `expert_profiles`, plus `preferred_time` and `recommended_actions` on `consultations`, preserving `V1` columns (`crop_id`, `topic`, `question`, `photo_url`, `scheduled_at`) mapped cleanly in `Consultation.java`.

### C. `frontend/src/app/consultations/[id]/call/page.tsx` & `JitsiMeetingFrame.tsx`
Browser video calling must enforce backend authorization before rendering the meeting frame, stay SSR-safe in Next.js 15, and give the expert an effortless transition from live call to saving digital advice.

- **Pre-Flight Room Authorization (`loadRoom`):** Calls `GET /api/v1/consultations/{id}/room`. If the user is unauthorized (`401`) they redirect to `/login`; if the consultation isn't `APPROVED` or belongs to someone else (`400`/`404`), a clean unavailable state renders instead of leaking a Jitsi URL.
- **Zero-Conflict Client IFrame (`JitsiMeetingFrame.tsx`):** Embeds `https://${jitsiDomain}/${videoRoomId}#userInfo.displayName=...&config.prejoinPageEnabled=false` with `allow="camera; microphone; fullscreen; display-capture; autoplay"` plus an **"Open Call in New Tab"** fallback link—avoiding React 19 peer dependency conflicts and SSR hydration errors.
- **In-Call Context & Advice Completion:** Displays the linked crop snapshot in a side panel and gives `EXPERT` users an **"End & Save Advice Note"** button wired directly to `CompleteAdviceModal` (`PATCH /api/v1/expert/consultations/{id}/complete`).

---

## 3. Break-It-On-Purpose Lab

**Goal:** Prove that unauthorized participants cannot access `/api/v1/consultations/{id}/room` and that video rooms cannot be entered before approval or after completion.

### Experiment: Bypass Participant Check in `ConsultationService.getVideoRoomAccess`
1. Open `backend/src/main/java/com/agritrack/expert/ConsultationService.java` and temporarily change `consultationRepository.findByIdAndParticipant(consultationId, userId)` to `consultationRepository.findById(consultationId)`.
2. Run the backend test suite from `backend/`:
   ```powershell
   mvn test
   ```
3. **What Fails & Why:** `ExpertConsultationIntegrationTest#shouldEnforceIdorInvalidTransitionsAndRoleIsolation` immediately fails because `farmerB` and `expertB` receive `200 OK` (leaking Farmer A's private `videoRoomId`!) instead of the asserted `404 Not Found`.
4. **Restore:** Change `findById` back to `findByIdAndParticipant(consultationId, userId)` and re-run `mvn test` to confirm `Tests run: 17, Failures: 0` passes again.

---

## 4. Explain-It-Back Interview Questions

1. **Why generate `videoRoomId` with `128-bit SecureRandom` only when `status == APPROVED` instead of deriving it from `consultation.getId()`?**
   - *Answer:* Public Jitsi Meet (`meet.jit.si`) rooms allow anyone who knows the room URL to join. Deriving the room name from `consultation.id` would let anyone who ever saw the consultation ID join before approval or after completion, whereas minting a fresh `128-bit` random token only upon `APPROVED` (and hiding it once `COMPLETED`/`CANCELLED`) makes room names unguessable.

2. **How does `ConsultationService` avoid N+1 SQL queries when loading `GET /api/v1/expert/consultations` with farmer details and linked crops?**
   - *Answer:* Instead of querying `UserRepository` and `FarmerCropRepository` inside a loop for every `Consultation` row, `toResponses(...)` collects all `farmerId`, `expertId`, and `farmerCropId` UUIDs into sets and performs batch `findAllById(...)` queries once per response list.

3. **Why does `ConsultationController` expose `GET /api/v1/consultations/{id}/room` as a single shared endpoint rather than separate `/farmer/.../room` and `/expert/.../room` routes?**
   - *Answer:* Both roles participate in the same video room object (`VideoRoomAccessResponse`), differing only in `participantRole` and `participantDisplayName`. A single endpoint guarded by `@PreAuthorize("hasAnyRole('FARMER', 'EXPERT')")` plus `findByIdAndParticipant(id, user.getId())` avoids duplicate controller/service code while blocking `BUYER` (`403`) and unrelated farmers/experts (`404`).

4. **Why embed Jitsi via a clean client IFrame component instead of building custom WebRTC signaling + TURN servers?**
   - *Answer:* Custom WebRTC requires signaling WebSockets, STUN/TURN relay servers (which incur bandwidth fees behind symmetric NATs), and browser codec maintenance. Embedding `meet.jit.si` keeps infrastructure cost at ₹0 while providing screen sharing, mobile responsiveness, and multi-participant audio/video out of the box.

---

## 5. Free-Tier Trade-offs & 100x Scaling Note

- **Free-Tier Trade-offs Made in Phase 5:**
  - **Public `meet.jit.si` IFrame Rooms:** Zero TURN/SFU server cost, though reliant on `meet.jit.si`'s public lobby/auth policies (mitigated with unguessable `128-bit` room IDs and the "Open Call in New Tab" fallback).
  - **External Crop Photo URLs:** Farmers paste an optional image URL (e.g., Cloudinary free tier) rather than storing binary blobs in PostgreSQL.
- **At 100x Scale:**
  - Deploy a **self-hosted Jitsi Videobridge (JVB)** or LiveKit cluster issuing **short-lived signed JWT room tokens** (`?jwt=...`) per participant so even someone who intercepts a room URL cannot join without a server-signed room token.
  - Add **signed Cloudinary/S3 direct uploads** with server-side MIME/size validation for leaf disease photos, plus WebSocket/push notifications (`FCM` or email) when an expert approves a call.
