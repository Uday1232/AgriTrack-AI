# AgriTrack AI — Phase 1 Study Guide: Monorepo, Database Schema & 3-Role Auth

**Phase Scope:** Monorepo setup, PostgreSQL 16 (Docker port `5435`), Flyway `V1__init_schema.sql` (all 7 core tables), Spring Security 6 stateless JWT + RBAC (`FARMER`, `EXPERT`, `BUYER`), and Next.js auth shell with English/Marathi (`EN | MR`) switching.

---

## 1. Plain-English Architecture & Data Flow

In Phase 1, **AgriTrack AI** puts security and data integrity in place before any feature screens are built. Instead of storing session state in server memory (which breaks when a free-tier container restarts or scales), the Spring Boot backend issues a **signed JSON Web Token (JWT)** on login or registration. Every subsequent API call carries `Authorization: Bearer <token>`, which is verified cryptographically on the server before `@PreAuthorize` checks whether the caller's role (`FARMER`, `EXPERT`, or `BUYER`) is allowed to touch that endpoint.

Meanwhile, **Flyway** acts as the single source of truth for PostgreSQL 16. Rather than letting Hibernate auto-modify tables (`ddl-auto=update`, which is dangerous in production), Hibernate runs in **`ddl-auto=validate`** mode—meaning the application refuses to boot if Java `@Entity` classes drift from `V1__init_schema.sql`.

```text
+-------------------------------------------------------------------------+
|                        Next.js 15 Frontend (Port 3000)                  |
|  [/] Landing  |  [/login]  |  [/register]  |  [/farmer|/expert|/buyer]  |
|  - EN/MR LanguageProvider    - Stores JWT in localStorage               |
+------------------------------------+------------------------------------+
                                     | HTTPS / JSON + Authorization: Bearer <JWT>
                                     v
+-------------------------------------------------------------------------+
|                    Spring Boot 3.4 Backend (Port 8080)                  |
|                                                                         |
|  1. CORS Filter (http://localhost:3000)                                 |
|  2. JwtAuthenticationFilter  --> parses HMAC-SHA256 JWT via JwtService  |
|     - valid token: populates SecurityContext (ROLE_FARMER/EXPERT/BUYER) |
|     - invalid/missing: clears context -> 401 RFC 7807 ProblemDetail     |
|  3. SecurityFilterChain + @EnableMethodSecurity (@PreAuthorize)         |
|     - wrong role -> AccessDeniedHandler -> 403 RFC 7807 ProblemDetail   |
|  4. AuthController / Ping Controllers -> AuthService -> UserRepository  |
+------------------------------------+------------------------------------+
                                     | JDBC + Hibernate (ddl-auto=validate)
                                     v
+-------------------------------------------------------------------------+
|              PostgreSQL 16 (Docker 127.0.0.1:5435 -> 5432)              |
|  Flyway V1__init_schema.sql:                                            |
|  users | expert_profiles | farmer_crops | crop_ai_plans |               |
|  mandi_prices | consultations | trade_requests                          |
+-------------------------------------------------------------------------+
```

---

## 2. Top 3 Core / Riskiest Files Explained Block-by-Block

### A. `backend/src/main/java/com/agritrack/auth/SecurityConfig.java`
This file defines the security perimeter of the entire backend. A single misconfiguration here can accidentally leave endpoints public or return raw HTML/stack traces instead of structured JSON.

- **Annotations (`@Configuration`, `@EnableMethodSecurity`):** Activates Spring Security and enables method-level `@PreAuthorize("hasRole('...')")` annotations on feature controllers (`FarmerPingController`, `ExpertPingController`, `BuyerPingController`).
- **`securityFilterChain(HttpSecurity http)`:**
  - Disables CSRF (`csrf(AbstractHttpConfigurer::disable)`) because the API is strictly stateless and uses `Authorization: Bearer` headers instead of browser cookies.
  - Enforces `SessionCreationPolicy.STATELESS`, ensuring Spring never creates `JSESSIONID` HTTP sessions.
  - Registers custom `authenticationEntryPoint` (`401`) and `accessDeniedHandler` (`403`) that serialize RFC 7807 `ProblemDetail` JSON (`application/problem+json`) so the frontend always receives uniform error objects.
  - Permits only `OPTIONS /**` (CORS preflight) and `POST /api/v1/auth/register`, `/api/v1/auth/login`. Every other endpoint—including `/api/v1/auth/me` and `/ping`—requires authentication.
  - Inserts `JwtAuthenticationFilter` *before* `UsernamePasswordAuthenticationFilter` so JWTs are evaluated on every incoming request.
- **`passwordEncoder()` & `corsConfigurationSource()`:** Configures `BCryptPasswordEncoder` for salted password hashing and restricts cross-origin requests to `${app.cors.allowed-origins}` (`http://localhost:3000`).

### B. `backend/src/main/java/com/agritrack/auth/JwtAuthenticationFilter.java`
This filter runs once per HTTP request (`OncePerRequestFilter`) and bridges stateless JWT headers with Spring Security's `SecurityContextHolder`.

- **Header Extraction (`doFilterInternal`):** Checks for an `Authorization` header starting with `"Bearer "`. If missing or blank, it passes the request down the chain *without* setting an authentication object—allowing public endpoints to succeed and protected endpoints to fail cleanly at `AuthenticationEntryPoint`.
- **Token Verification (`jwtService.parseAndValidate`):** Verifies the HMAC-SHA256 signature and expiration timestamp.
- **Principal Hydration (`userDetailsService.loadUserByUsername`):** Loads the `AuthenticatedUser` (containing `UUID id`, `Role`, and `ROLE_<ROLE>` granted authority) and stores a `UsernamePasswordAuthenticationToken` in `SecurityContextHolder`.
- **Fail-Closed Catch Block:** Catches `JwtException`, `UsernameNotFoundException`, and `IllegalArgumentException`, clears `SecurityContextHolder`, and never leaks token-parsing stack traces to the caller.

### C. `backend/src/main/resources/db/migration/V1__init_schema.sql`
This migration creates all 7 domain tables up front so every later phase builds on verified relational integrity.

- **UUID Primary Keys (`DEFAULT gen_random_uuid()`):** Prevents sequential ID enumeration (`1, 2, 3...`), reducing IDOR probing surface across `/farmer`, `/expert`, and `/marketplace` resources.
- **Database-Level `CHECK` Constraints:** Enforces valid enums (`role IN ('FARMER', 'EXPERT', 'BUYER')`, `preferred_language IN ('EN', 'MR')`, crop `status`, consultation `status`, trade `request_type`) and positive numeric invariants (`area_acres > 0`, `quantity_quintals > 0`), plus self-dealing guards (`chk_consultations_distinct_parties`, `chk_trade_requests_distinct_parties`).
- **Targeted Composite Indexes:** Creates `idx_farmer_crops_discovery (state, district, crop_name, status)`, `idx_mandi_prices_lookup (state, district, commodity, arrival_date DESC)`, and `idx_crop_ai_plans_crop_lang (crop_id, language, created_at DESC)` to keep future discovery and AI-cache queries fast on free-tier Postgres.

---

## 3. Break-It-On-Purpose Lab

**Goal:** Prove that RBAC isolation and Flyway schema validation actually catch security and schema regressions instead of silently passing.

### Experiment: Bypass Role Isolation on `/api/v1/expert/ping`
1. Open `backend/src/main/java/com/agritrack/expert/ExpertPingController.java` and temporarily remove `@PreAuthorize("hasRole('EXPERT')")` (or change it to `hasRole('FARMER')`).
2. Run the integration test suite from `backend/`:
   ```powershell
   mvn test
   ```
3. **What Fails & Why:** `AuthAndRbacIntegrationTest#shouldEnforceStrictRbacIsolationBetweenFarmerExpertAndBuyer` immediately fails with an `AssertionError` expecting HTTP `403 Forbidden` when a `FARMER` or `BUYER` token hits `/api/v1/expert/ping` (or expecting `200 OK` for `EXPERT`).
4. **Restore:** Put `@PreAuthorize("hasRole('EXPERT')")` back and re-run `mvn test` to confirm `Tests run: 4, Failures: 0` returns.

*(Bonus experiment: Change `length = 20` on `role` in `User.java` or rename a column in `User.java` without editing `V1__init_schema.sql`, then run `mvn test`. Hibernate `ddl-auto=validate` will abort Spring startup with `SchemaManagementException` before a single HTTP request is served.)*

---

## 4. Explain-It-Back Interview Questions

1. **Why use `ddl-auto=validate` with Flyway instead of `ddl-auto=update`?**
   - *Answer:* `ddl-auto=update` only adds columns/tables and cannot safely manage renames, `CHECK` constraints, partial/composite indexes, or rollbacks, risking silent schema drift across environments. Flyway versions every DDL change deterministically in Git, and `validate` guarantees at startup that JPA entities match the exact migrated PostgreSQL schema.

2. **Why store `ROLE_FARMER` / `ROLE_EXPERT` / `ROLE_BUYER` in Spring Security and enforce `@PreAuthorize` if the JWT already contains a `role` claim?**
   - *Answer:* Two reasons: (1) Defense in depth—checking `@PreAuthorize` at the controller/method boundary protects endpoints regardless of client routing; and (2) `JwtAuthenticationFilter` loads fresh user details from `UserRepository`, so if an account is deleted or its role changes, stale tokens cannot retain old privileges.

3. **How does `GlobalExceptionHandler` + `SecurityConfig` prevent information leakage (RFC 7807)?**
   - *Answer:* Filter-level auth failures (`401`/`403`) happen before MVC controllers run, so `SecurityConfig` handles them via `AuthenticationEntryPoint` and `AccessDeniedHandler`. Controller/service exceptions (`MethodArgumentNotValidException`, `ResourceConflictException`, `BadCredentialsException`, unexpected `Exception`) are caught by `@RestControllerAdvice`. Both paths return standardized `ProblemDetail` JSON (`title`, `status`, `detail`, `type`) and log internal stack traces only on the server.

4. **Why is `scripts/patch-fs.js` guarded by `process.platform === 'win32'` in the frontend?**
   - *Answer:* Windows `exFAT` drives return `EISDIR`/`UNKNOWN` on `fs.readlink` for non-symlink directories instead of `EINVAL`, which breaks Next.js/Webpack module resolution during `next build`. Guarding the patch with `process.platform === 'win32'` fixes local Windows builds while leaving Linux/Vercel production builds completely untouched.

---

## 5. Free-Tier Trade-offs & 100x Scaling Note

- **Free-Tier Trade-offs Made in Phase 1:**
  - **JWT in `localStorage` vs `HttpOnly` Cookies:** Storing the Bearer token in `localStorage` simplifies cross-origin deployment between Vercel (frontend) and Render (backend) without complex same-site/domain cookie setups, though it requires strict XSS hygiene (no raw HTML injection).
  - **Database lookup in `JwtAuthenticationFilter`:** Every authenticated request queries `users` by email (`idx` on `UNIQUE email`). At low-to-medium traffic on PostgreSQL 16, an indexed PK/unique lookup takes `< 1 ms`, avoiding Redis infrastructure costs.
- **At 100x Scale:**
  - Introduce short-lived access tokens (15 min) + refresh token rotation (`HttpOnly; Secure; SameSite=Lax` cookies behind a shared reverse proxy/custom domain).
  - Cache `UserDetails` in Caffeine/Redis for 60 seconds (or trust stateless JWT claims with a fast token-revocation bloom filter/version counter) to remove the per-request `SELECT` on `users`.
  - Add PgBouncer / connection pooling in front of managed PostgreSQL to handle thousands of concurrent serverless/container connections.
