# AgriTrack AI — Phase 9 Learning Guide: Hyper-Local Weather & Spraying Advisor + Role-Filtered Agri-News

---

## 1. Plain-English Architecture & Data Flow

Phase 9 adds two daily-decision features on top of the existing monorepo without breaking `V1`–`V9` schemas or spending money on paid weather/news APIs:

1. **Hyper-Local Weather & Spraying Window Advisor (`/weather` + `/farmer` spray strip):**
   - When a user opens `/farmer` or `/weather`, the frontend calls `GET /api/v1/weather/advisory?state=&district=`.
   - `WeatherAdvisoryService` resolves `(state, district)` to `(latitude, longitude)` in PostgreSQL (`district_coordinates`, seeded with 45 Indian agricultural districts in `V10__weather_and_agri_news.sql`), defaulting to the logged-in user's profile district (or Nashik, Maharashtra if unmatched).
   - It delegates to `WeatherForecastCacheService` (`@Cacheable(cacheNames = "weatherAdvisories", unless = "#result.dataSource() == 'FALLBACK'")`), which calls `OpenMeteoClient` (`RestClient` to `api.open-meteo.com/v1/forecast` for current, 48-hour hourly, and 5-day daily weather in `Asia/Kolkata`).
   - Deterministic agronomy rules translate raw weather metrics into a clear `SprayVerdict` (`OPTIMAL`, `CAUTION`, or `AVOID`), next best spraying window, irrigation guidance, and fungal risk alerts. If Open-Meteo is unreachable, a deterministic seasonal fallback is returned and intentionally **excluded** from the 30-minute Caffeine cache.

2. **Role-Filtered Agri-News & Expert Field Advisories (`/news`):**
   - `AgriNewsService` combines two feeds inside `agri_news_items`:
     - **Automated PIB Agriculture RSS ingestion** via `PibRssClient` (scheduled every 6 hours + manual `POST /api/v1/news/sync`), using an XXE-hardened `DocumentBuilderFactory` and partial unique index `uq_agri_news_external_url` to prevent duplicate rows.
     - **Verified Expert Field Advisories** posted via `POST /api/v1/expert/news` (`@PreAuthorize("hasRole('EXPERT')")`), stored with `is_expert_advisory = true`.
   - `GET /api/v1/news` filters items for the caller's role (`ALL` + requested/current role), category, and search text, while the frontend renders bilingual Marathi (`titleMr`/`summaryMr`) when `MR` mode is active (falling back to English when optional Marathi fields are omitted).

```
+-----------------------------------------------------------------------------+
|                        FRONTEND (Next.js App Router)                        |
|                                                                             |
|  Navbar ("Agri Hub" dropdown -> /weather, /news)                            |
|  /farmer -> <FarmerSprayStrip /> (compact daily verdict)                    |
|  /weather -> State/District selector + Verdict Card + 24h Strip + 5d Grid   |
|  /news -> Role tabs + Category pills + Bilingual Cards + Expert Modal       |
+-----------------------+-----------------------------------+-----------------+
                        | JWT Bearer                        | JWT Bearer
                        v                                   v
+---------------------------------------+   +---------------------------------+
|   WeatherController (/api/v1/weather) |   | AgriNewsController (/news)      |
+-------------------+-------------------+   +----------------+----------------+
                    |                                        |
                    v                                        v
+---------------------------------------+   +---------------------------------+
| WeatherAdvisoryService                |   | AgriNewsService                 |
|  -> district_coordinates (45 seeded)  |   |  -> @Scheduled (6h) / sync()    |
|  -> WeatherForecastCacheService       |   |  -> PibRssClient (XXE-safe DOM) |
|     @Cacheable("weatherAdvisories",   |   |  -> Expert publish (EXPERT RBAC)|
|       unless="dataSource=='FALLBACK'")|   +----------------+----------------+
+-------------------+-------------------+                    |
                    | cache miss                             | upsert / query
                    v                                        v
+---------------------------------------+   +---------------------------------+
| OpenMeteoClient (Spring RestClient)   |   | PostgreSQL 16                   |
|  -> api.open-meteo.com (no key, ₹0)   |   |  - district_coordinates        |
|  -> deterministic FALLBACK on timeout |   |  - agri_news_items (V10)        |
+---------------------------------------+   +---------------------------------+
```

---

## 2. Top 3 Core / Riskiest Files Explained Block-by-Block

### File 1: `backend/src/main/java/com/agritrack/weather/WeatherForecastCacheService.java`
- **Spring AOP Cache Boundary:** Caching lives in a separate Spring bean (`WeatherForecastCacheService`) called by `WeatherAdvisoryService` rather than as a private/self-invoked method inside `WeatherAdvisoryService`. That guarantees Spring's `@Cacheable` proxy actually intercepts calls.
- **Fallback Cache Exclusion (`unless = "#result.dataSource() == 'FALLBACK'"`):** Live Open-Meteo responses stay cached in Caffeine (`weatherAdvisories`, 30-minute TTL, max 500 entries). However, if Open-Meteo fails transiently and returns a deterministic `FALLBACK` forecast, `unless` keeps that degraded payload out of the cache so the very next request can recover immediately.
- **Deterministic Spray Verdict Rules (`evaluateSprayVerdict`):**
  - `AVOID`: precipitation probability `>= 45%`, wind speed `> 18.0 km/h`, or temperature `>= 37.0 °C`.
  - `CAUTION`: precipitation probability `>= 20%`, wind speed `> 12.0 km/h`, relative humidity `> 85%`, or temperature `>= 33.0 °C`.
  - `OPTIMAL`: calm, dry, moderate conditions ideal for chemical spray adherence without drift or wash-off.
- **Best Spraying Window (`findBestSprayingWindow`):** Scans the next 48 hours and prioritizes `OPTIMAL` daylight application windows between `06:00–10:00` or `16:00–18:00` IST (avoiding mid-day evaporation and night spraying).

### File 2: `backend/src/main/java/com/agritrack/news/PibRssClient.java`
- **XXE Security Hardening:** External RSS XML is untrusted input. Before parsing XML bytes/strings, `DocumentBuilderFactory` explicitly enables `XMLConstants.FEATURE_SECURE_PROCESSING` and disables DOCTYPE declarations and external entities:
  - `http://apache.org/xml/features/disallow-doctype-decl = true`
  - `http://xml.org/sax/features/external-general-entities = false`
  - `http://xml.org/sax/features/external-parameter-entities = false`
  - `setXIncludeAware(false)` and `setExpandEntityReferences(false)`
- **Safe Normalization & Deduplication:** HTML markup inside `<description>` is stripped cleanly before persistence, RFC 1123 `<pubDate>` strings are parsed safely, and `AgriNewsService.syncPibNews()` checks existing `externalUrl` values backed by the partial unique index `uq_agri_news_external_url` in `V10__weather_and_agri_news.sql` so repeated manual or 6-hour scheduled syncs never create duplicate articles.

### File 3: `frontend/src/app/news/page.tsx` & `frontend/src/components/Navbar.tsx`
- **Navbar Consolidation (`Agri Hub` Dropdown):** Instead of crowding the top bar with extra top-level links across 3 roles, `Navbar.tsx` adds a single **"Agri Hub" (`कृषी माहिती`)** dropdown menu for all authenticated users linking to `/weather` and `/news` (with `Escape` and outside-click dismissal, plus clean mobile drawer entries), while keeping the root `<LanguageProvider>` `MR | EN` persistence intact across navigation.
- **Role-Filtered Feed (`For My Role` Default):** On `/news`, selecting `For My Role` omits the `role` query parameter so the backend returns items targeting `ALL` plus the authenticated user's role (`FARMER`, `BUYER`, or `EXPERT`), while explicit tabs (`All`, `Farmers`, `Buyers`, `Experts`) filter deliberately.
- **Bilingual Fallback & Expert Publishing:** Cards render `titleMr` / `summaryMr` in Marathi mode and fall back cleanly to `titleEn` / `summaryEn` when an RSS item or expert note only has English text. Logged-in `EXPERT` users also see **"Publish Field Advisory"**, opening `PublishAdvisoryModal.tsx` (`POST /api/v1/expert/news`).

---

## 3. Break-It-On-Purpose Lab

**Goal:** Prove that the XML External Entity (XXE) safeguard in `PibRssClient` actively blocks malicious RSS payloads before DOM parsing executes.

1. Open `backend/src/main/java/com/agritrack/news/PibRssClient.java`.
2. Temporarily comment out the line enabling `"http://apache.org/xml/features/disallow-doctype-decl"` inside the `DocumentBuilderFactory` setup.
3. Run the Phase 9 integration suite from `backend/`:
   ```powershell
   mvn test "-Dtest=WeatherAndNewsIntegrationTest"
   ```
4. **Expected Failure:** `shouldParsePibRssWithXxeGuardDeduplicateAndFilterRoleCategory` fails because `assertThatThrownBy(() -> pibRssClient.parseRssXml(xxePayload)).isInstanceOf(IllegalStateException.class)` no longer throws when a `<!DOCTYPE>` payload is supplied.
5. **Restore & Re-verify:** Uncomment `"http://apache.org/xml/features/disallow-doctype-decl"` and re-run `mvn test "-Dtest=WeatherAndNewsIntegrationTest"` to confirm all `3` tests pass again.

---

## 4. Explain-It-Back Interview Questions

1. **Why did we put `@Cacheable("weatherAdvisories")` in `WeatherForecastCacheService` instead of calling a `@Cacheable` method inside `WeatherAdvisoryService`?**
   - Spring caching uses runtime AOP proxies. A direct `this.getForecast(...)` call inside the same bean bypasses the proxy completely and never hits Caffeine. Extracting the cached boundary into `WeatherForecastCacheService` ensures proxy interception works, and pairing it with `unless = "#result.dataSource() == 'FALLBACK'"` prevents temporary Open-Meteo outages from being cached for 30 minutes.
2. **How do you parse external government RSS feeds in Java safely without adding heavy third-party XML libraries?**
   - Configure JDK's built-in `DocumentBuilderFactory` with `XMLConstants.FEATURE_SECURE_PROCESSING`, `disallow-doctype-decl = true`, `external-general-entities = false`, `external-parameter-entities = false`, `setXIncludeAware(false)`, and `setExpandEntityReferences(false)` before parsing, then sanitize HTML fragments from descriptions.
3. **Why does `V10__weather_and_agri_news.sql` use a partial unique index on `external_url` instead of a regular `UNIQUE` constraint?**
   - Expert-authored field advisories (`is_expert_advisory = true`) do not have an `external_url` (`NULL`). A partial unique index (`WHERE external_url IS NOT NULL`) guarantees zero duplicate syndicated RSS links while allowing unlimited expert advisories with `NULL` external URLs.
4. **How did you keep the frontend UX uncluttered after adding two new cross-role tools (`/weather` and `/news`)?**
   - By grouping both routes under a single **"Agri Hub"** dropdown in `Navbar.tsx` rather than adding two more top-level nav links, and surfacing a single compact `FarmerSprayStrip` widget on `/farmer` that links out to `/weather` for the full 24-hour and 5-day breakdown.

---

## 5. Free-Tier Trade-offs & 100x Scaling Note

- **Current ₹0 Free-Tier Design:**
  - `district_coordinates` stores 45 pre-seeded Indian agricultural districts in PostgreSQL instead of paying for a geocoding API, and weather data comes directly from Open-Meteo's free unauthenticated forecast endpoint cached in-process with Caffeine (`30m` TTL).
  - Agri-news runs on a 6-hour Spring `@Scheduled` RSS poll inside the single backend instance with manual bilingual starter rows and expert-created advisories.
- **What Changes at 100x Scale:**
  1. **Distributed Cache & Grid Rounding:** Replace single-instance Caffeine with Redis and snap lookups to `0.1°` lat/lon grid cells so multiple backend replicas share warm Open-Meteo responses and stay under upstream rate limits.
  2. **PostGIS / Pincode Geocoding:** Move from 45 district centroids to village/pincode geospatial lookup backed by PostGIS or a dedicated open geocoding index.
  3. **Dedicated News Ingestion Worker & Async Translation:** Move RSS polling out of the web tier into an idempotent queue worker that automatically translates `titleEn`/`summaryEn` into Marathi/regional languages on ingest instead of relying on English fallback for syndicated items.
