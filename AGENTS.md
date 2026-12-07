# AgriTrack AI — Workspace Rules & Architecture Blueprint

## 1. Project Overview
AgriTrack AI is a ₹0 free-tier, AI-integrated Agri-Tech platform connecting three roles:
- **FARMER:** Registers crops, tracks full crop lifecycle/history, views All-India live mandi prices, generates AI crop plans & price forecasts (English + Marathi), books video consultations with experts, and accepts/negotiates buyer requests.
- **EXPERT:** Creates a verified agricultural profile, reviews incoming farmer guidance requests (with crop details/photos), schedules and conducts browser-based video calls, and saves digital advice notes.
- **BUYER (Trader):** Discovers farmers' ready/upcoming harvests by state/district/crop, sends direct purchase offers (`READY_STOCK`), and sends pre-production demand requests (`PRODUCTION_DEMAND`, e.g., "Can you grow 10 tons of onion by next season?").

## 2. Strict ₹0 Free-Tier Tech Stack (No Paid Services, No Separate Python Service)
- **Backend:** Java 21, Spring Boot 3.4+, Maven, Spring Web MVC, Spring Security 6 (JWT + RBAC), Spring Data JPA, Flyway (`ddl-auto=validate`), Bean Validation, Spring Scheduling (`@Scheduled`), Caffeine Cache (`@Cacheable`, in-memory — NO Redis needed).
- **External Integrations (via Spring `RestClient`):**
  - Live Mandi Prices: `data.gov.in` Agmarknet API with automatic PostgreSQL fallback & realistic demo seed data if API key is missing/rate-limited.
  - AI Engine: Google Gemini REST API (`gemini-2.5-flash` free tier) using Structured JSON output (`responseMimeType: "application/json"`). Never call Gemini on page refresh — persist plans in `crop_ai_plans`.
- **Database:** PostgreSQL 16 (Docker Compose locally on `127.0.0.1:5435:5432`; Neon/Supabase free tier for production).
- **Frontend:** Next.js 14/15 (App Router), React, TypeScript (strict), Tailwind CSS, Lucide React, lightweight Marathi/English i18n dictionary.
- **Video Calling:** `@jitsi/react-sdk` (100% free, browser-to-browser, room ID generated securely on backend only for approved consultations).
- **Media Storage:** Cloudinary free tier (unsigned/signed upload) or local dev fallback.
- **Deployment Target:** Backend on Render (Docker free tier) + Frontend on Vercel/Netlify (free tier).

## 3. Architecture & Engineering Guardrails
- **Monorepo Layout:** `backend/` (Spring Boot), `frontend/` (Next.js), `docker-compose.yml`, `docs/learning/`.
- **Package by Feature (Backend):** `com.agritrack.{common, auth, farmer, mandi, ai, expert, marketplace}`.
- **Security Rules:**
  - Stateless JWT authentication with BCrypt password hashing.
  - Strict role enforcement via `@PreAuthorize("hasRole('FARMER' | 'EXPERT' | 'BUYER')")`.
  - Strict ownership (IDOR) checks: a farmer can only edit/view their own crops; only the assigned farmer & expert can access a consultation's `video_room_id`.
  - Global error handling with `@RestControllerAdvice` returning RFC 7807 `ProblemDetail` (never leak stack traces or SQL errors).
  - Never hardcode API keys or secrets; use `.env.example` and environment variables.
- **Clean UI Rules:** Mobile-first, clean agri-tech palette (forest emerald `#15803D`, warm earth/amber `#D97706`, clean light background `#F8FAFC`), zero dev/debug badges on screen, Marathi + English toggle.

## 4. Six-Phase Execution Plan (Execute ONE Phase at a Time)
- **Phase 1:** Workspace inspection, monorepo setup, Docker Postgres (port `5435`), Flyway `V1__init_schema.sql` (all core tables), 3-role JWT Auth + RBAC + Auth tests.
- **Phase 2:** Farmer Portal APIs & UI — Crop Registration, Lifecycle (`PLANNED` -> `GROWING` -> `HARVESTED`), Crop History & Profit Tracking.
- **Phase 3:** All-India Live Mandi Prices — `data.gov.in` `RestClient`, `@Scheduled` sync job, Caffeine Cache, seed fallback, state/district/crop filter UI.
- **Phase 4:** AI Crop Planner & Price Forecast — Gemini Structured JSON service, historical mandi trend context injection, Marathi/English plan storage & UI.
- **Phase 5:** Expert Portal & Video Calling — Expert profile, consultation request workflow, secure `video_room_id`, Jitsi browser video call + advice notes.
- **Phase 6:** Buyer Marketplace & Free Deployment — Harvest discovery, `READY_STOCK` & `PRODUCTION_DEMAND` negotiation flow, Dockerfiles, README, Render + Vercel deployment configs.

## 5. Mandatory Phase Gate & Learning PDF Rule (Rule P6)
At the end of EVERY phase, BEFORE asking for approval:
1. Run backend tests (`mvn test`) and/or frontend build (`npm run lint && npm run build`) and report real results.
2. Generate `docs/learning/phase-N.md` (cleanly formatted so it exports directly to a PDF study guide) containing these exact 5 sections:
   - **1. Plain-English Architecture & Data Flow** (with an ASCII diagram)
   - **2. Top 3 Core / Riskiest Files Explained Block-by-Block**
   - **3. Break-It-On-Purpose Lab** (1 hands-on experiment to break a rule/test and watch the safeguard catch it)
   - **4. Explain-It-Back Interview Questions** (3–4 tough technical questions with crisp answers)
   - **5. Free-Tier Trade-offs & 100x Scaling Note**
3. List all created/modified files and **WAIT for explicit user approval** before starting the next phase.