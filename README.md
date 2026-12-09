# AgriTrack AI

**AgriTrack AI** is a zero-cost (₹0 free-tier), bilingual (**English + मराठी**) Agri-Tech platform built with **Spring Boot 3.4 (Java 21)**, **PostgreSQL 16 + Flyway**, and **Next.js 15 (App Router + TypeScript + Tailwind CSS)**. It connects **Farmers**, **Agricultural Experts**, and **Buyers / Traders** across India in a single secure workflow.

---

## Architecture Overview

```text
+-------------------------------------------------------------------------+
|               Next.js 15 Frontend (Vercel / Netlify Free Tier)          |
|  - Bilingual EN | MR UI (Tailwind CSS + Lucide Icons)                   |
|  - Farmer: Crops, Profit Ledger, AI Plans, Expert Calls, Buyer Offers   |
|  - Expert: Verified Profile, Consultation Queue, Jitsi Call + Advice    |
|  - Buyer:  Harvest Discovery, Production Demand, Counter-Negotiation    |
|  - Shared: All-India Live Mandi Rates Explorer (/mandi)                 |
+------------------------------------+------------------------------------+
                                     | HTTPS + Authorization: Bearer <JWT>
                                     v
+-------------------------------------------------------------------------+
|             Spring Boot 3.4 Backend (Render Docker Free Tier)           |
|  - Spring Security 6 (Stateless JWT + @PreAuthorize RBAC + IDOR Guards) |
|  - Caffeine In-Memory Cache (30-min TTL, no Redis required)             |
|  - Spring RestClient -> data.gov.in Agmarknet + Google Gemini 2.5 Flash |
|  - RFC 7807 ProblemDetail Error Handling                                |
+------------------------------------+------------------------------------+
                                     | JDBC + Flyway (V1-V6, ddl-auto=validate)
                                     v
+-------------------------------------------------------------------------+
|              PostgreSQL 16 (Local Docker :5435 / Neon Free Tier)        |
|  users | farmer_crops | mandi_prices | crop_ai_plans |                  |
|  expert_profiles | consultations | trade_requests                       |
+-------------------------------------------------------------------------+
```

---

## ₹0 Free-Tier Tech Stack

| Layer | Technology | Free-Tier Strategy |
| :--- | :--- | :--- |
| **Backend** | Java 21, Spring Boot 3.4.5, Spring Security 6, JPA, Flyway | Single monolithic JAR (`backend/Dockerfile`) with `-XX:MaxRAMPercentage=75.0` |
| **Database** | PostgreSQL 16 | Docker Compose locally (`127.0.0.1:5435`); Neon or Supabase free tier in production |
| **Caching** | Caffeine (`spring-boot-starter-cache`) | In-JVM cache (`mandiPrices`, `mandiFilters`, `mandiTrends`) — zero Redis cost |
| **Live Mandi Feed** | `data.gov.in` Agmarknet REST API | Automatic PostgreSQL upsert + 12-day All-India seed fallback if key is omitted/rate-limited |
| **AI Engine** | Google Gemini 2.5 Flash REST API | Structured JSON (`responseSchema`) grounded in `mandi_prices` + deterministic EN/MR fallback |
| **Video Calling** | Jitsi Meet (`meet.jit.si`) | Browser-to-browser iframe rooms using unguessable 128-bit `SecureRandom` room IDs |
| **Frontend** | Next.js 15, React 19, TypeScript, Tailwind CSS | Static/client-rendered pages deployed free on Vercel or Netlify |

---

## Core Role Workflows

### 1. Farmer (`/farmer`, `/farmer/crops/[id]/plan`, `/farmer/consultations`, `/farmer/requests`)
- Register crops and track lifecycle (`PLANNED -> GROWING -> HARVESTED`), costs, revenue, and net profit/loss.
- Generate **English or Marathi AI Crop Plans & Price Forecasts** grounded in recent APMC mandi trends.
- Browse verified agricultural experts, submit crop-linked guidance requests, join Jitsi video calls, and review saved advice notes.
- Accept, counter-offer (`NEGOTIATING`), or reject incoming `READY_STOCK` offers and `PRODUCTION_DEMAND` contracts.

### 2. Agricultural Expert (`/expert`, `/consultations/[id]/call`)
- Publish credentials, specialization, languages, and time slots (`PUT /api/v1/expert/profile`).
- Review incoming requests with full farmer location and crop lifecycle context, approve & schedule (minting a secure `videoRoomId`), conduct browser video calls, and record digital advice notes.

### 3. Buyer / Trader (`/buyer`, `/mandi`)
- Discover `GROWING` and `HARVESTED` crops by crop, state, and district (without exposing farmers' private financial costs).
- Send direct `READY_STOCK` offers or `PRODUCTION_DEMAND` seasonal contracts to farmers, and accept or cancel farmer counter-offers.
- Explore All-India APMC mandi rates, market extremes, and 12-day price trends at `/mandi`.

---

## Local Development Setup

### Prerequisites
- Docker Desktop (for PostgreSQL 16 & Testcontainers)
- Java 21 + Maven 3.9+
- Node.js 20+

### 1. Start PostgreSQL 16
```bash
cp .env.example .env
docker compose up -d
```

### 2. Run the Backend
```bash
cd backend
mvn spring-boot:run
```
Backend starts on `http://localhost:8080` and automatically applies Flyway migrations `V1`–`V6` plus initial All-India mandi seed data.

### 3. Run the Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:3000`.

### 4. Verification & Test Suites
```bash
# Backend integration tests (Testcontainers PostgreSQL 16 — 20 tests)
cd backend
mvn test

# Frontend lint & production build
cd frontend
npm run lint && npm run build
```

---

## Step-by-Step ₹0 Free Deployment

1. **Database (Neon / Supabase Free Tier):**
   - Create a free PostgreSQL 16 database and copy its JDBC URL (`jdbc:postgresql://<host>/<db>?sslmode=require`), username, and password.
2. **Backend (Render Docker Free Tier):**
   - Connect your GitHub repository using `render.yaml` (Docker runtime, `rootDir: backend`).
   - Set environment variables: `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, `CORS_ALLOWED_ORIGINS` (your Vercel/Netlify URL), and optionally `DATA_GOV_API_KEY` + `GEMINI_API_KEY` (`JWT_SECRET` auto-generates).
3. **Frontend (Vercel or Netlify Free Tier):**
   - Set root directory to `frontend`, build command `npm run build`, and environment variable `NEXT_PUBLIC_API_BASE_URL=https://<your-render-service>.onrender.com`.
