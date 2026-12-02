# Prompt Cline — Mini Project Timesheet

Cara pakai:
- Taruh PRD di `docs/PRD.md` di dalam folder proyek (folder kosong yang sudah `git init`).
- Jalankan satu prompt per task Cline baru (tombol **+ New Task**), urut dari Fase 0. Model gratis punya konteks kecil, jadi jangan gabungkan fase.
- Fase 0 pakai **Plan mode**. Fase 1 dan seterusnya pakai **Act mode**.
- Setelah tiap fase selesai dan verifikasinya lolos, jalankan `git add . && git commit -m "fase N"`.
- Prompt ditulis dalam bahasa Inggris karena model gratis lebih stabil dengan instruksi Inggris. Teks antarmuka aplikasi tetap Bahasa Indonesia.

---

## Fase 0A — Aturan proyek dan rencana (Plan mode)

```text
Read docs/PRD.md fully. It is the single source of truth for this project.

Task 1: Create or overwrite AGENTS.md at the repo root with these rules:
- Environment: Windows 11 native, no Docker, no WSL. Use PowerShell commands only. Installed: JDK 17, Maven 3.9, Node 24 + npm, PostgreSQL (native), Python 3.12 (command is `python`, not `python3`), Git.
- Stack: backend Java 17 + Spring Boot 3.x (Maven), layers Presentation/API (controller + DTO), Service/Logic, Persistence (JPA entity + repository). Frontend React + TypeScript with Vite. Database PostgreSQL. Migrations with Flyway.
- Repo layout: backend/, frontend/, docs/, cdc-worker/ (optional, last).
- Never hardcode secrets. All config via environment variables, with fictional example values in .env.example.
- Never return stack traces, credentials, or other users' data in API errors.
- Work in small steps. After each step, run the build or test command and fix errors before moving on.
- Do not change files outside the scope of the current task.
- Only implement what is in the PRD. Out of scope: approval, payroll, calendar, HR integration, SSO, production deployment, daily hour limits.
- CDC (PostgreSQL to MongoDB) is optional and done last, only when I ask.

Task 2: Create docs/PLAN.md containing:
- Phase list: 1 backend skeleton+DB, 2 auth+users, 3 projects+timesheets, 4 reports, 5 backend tests+OpenAPI, 6 frontend skeleton+auth, 7 frontend features, 8 docs+acceptance tests, 9 final check.
- Final API contract table (method, path, role, request, response, status codes) taken from PRD section 5.
- Data model summary (users, projects, timesheets) from PRD section 4.
- Decisions: session via Spring Security HttpSession cookie, BCrypt password hashing, user re-checked from DB on every request so deactivation takes effect immediately, Vite dev proxy to /api, Flyway migrations, idempotent seed.

Do not write application code yet. Stop after creating these two files and summarize what you created.
```

---

## Fase 0B — Kontrak API final (Plan mode, lanjutan Fase 0)

```text
Read AGENTS.md, docs/PLAN.md, and docs/PRD.md sections 4 and 5. Create docs/API_CONTRACT.md. It is the exact contract that BOTH the mock frontend and the real backend must follow. Do not write application code.

Define precisely, with JSON examples (camelCase field names, dates as "YYYY-MM-DD"):
- User object: {id, name, email, role: "ADMIN"|"USER", active}. Login, /api/me, /api/users responses never contain a password.
- Error format for every error: {"status":400,"error":"Bad Request","message":"...","fieldErrors":{"durationMinutes":"..."}} (fieldErrors optional).
- Each endpoint in PRD section 5: method, path, role, request body or query params, success status and body, and every error status with its message. Include exact Indonesian messages: login failure "Email atau password salah", inactive "Akun tidak aktif", duplicate email "Email sudah terdaftar".
- Timesheet object: {id, userId, userName, projectId, projectCode, projectName, workDate, activity, durationMinutes, notes}. Create/update body: {workDate, projectId, activity, durationMinutes, notes?}.
- Paginated list: {items, page, size, totalItems, totalPages}, query params page (0-based), size, date_from, date_to, project_id, user_id.
- Report response: {rows:[{userId,userName,projectId,projectCode,projectName,entryCount,totalMinutes,totalFormatted}], grandTotalMinutes, grandTotalFormatted, grandEntryCount}. totalFormatted examples: "1 jam 30 menit", "45 menit", "0 menit".
- Business rules list: duration positive integer only; owner always from session; only owner may PUT/DELETE (admin gets 403 on others' entries); USER passing another user_id gets 403; date_from > date_to gives 400; date filters inclusive; inactive project cannot be used.

Stop after creating the file and summarize.
```

---

## Fase F1 — Frontend skeleton, Tailwind, API layer dengan mock

```text
Read AGENTS.md, docs/PLAN.md, and docs/API_CONTRACT.md. Implement Phase F1 only.

Environment check first (PowerShell): run `node -v` and `npm -v`. If either fails, stop and tell me.

1. Create the frontend: `npm create vite@latest frontend -- --template react-ts` (answer any interactive prompts with: React, TypeScript, no extra options), then `cd frontend; npm install`.
2. Install: `npm install react-router-dom` and Tailwind CSS v4 with the Vite plugin: `npm install tailwindcss @tailwindcss/vite`. Add the tailwindcss() plugin to vite.config.ts and put `@import "tailwindcss";` at the top of src/index.css. Remove the default Vite demo CSS and demo content. Use Tailwind utility classes only; no other UI library.
3. vite.config.ts: dev server proxy `/api` -> http://localhost:8080.
4. src/types.ts: TypeScript types for every object in docs/API_CONTRACT.md.
5. API layer in src/api/:
   - api.ts: an `Api` interface with one method per endpoint (login, logout, me, listUsers, createUser, updateUser, listProjects, listTimesheets, createTimesheet, getTimesheet, updateTimesheet, deleteTimesheet, getReport), typed with src/types.ts.
   - ApiError class carrying status, message, fieldErrors.
   - mockApi.ts: in-memory implementation that STRICTLY enforces the contract and business rules: same status codes and Indonesian messages, role checks (USER vs ADMIN), duration must be a positive integer (reject empty, 0, negative, fractional), owner-only update/delete, USER cannot read others' entries or filter by another user, inclusive date filters, date_from > date_to rejected, duplicate email rejected, inactive accounts cannot login, pagination, and report aggregation computed from the entries with totalFormatted. Seed it with 1 admin, 2 users, 4 active + 1 inactive project, and about 25 timesheet entries across users. Add a small artificial delay (300 ms). Keep the logged-in user in sessionStorage so refresh keeps the session.
   - index.ts: exports `api`, chosen by `import.meta.env.VITE_USE_MOCK` ("true" uses mockApi; otherwise it will use httpApi, which will be written later in the integration phase; for now index.ts may throw a clear error if mock is off).
6. Create frontend/.env.development with VITE_USE_MOCK=true and frontend/.env.example documenting it.
7. AuthContext (loads me() on startup, login(), logout()), ProtectedRoute, AdminRoute, a layout with navbar showing name and role, Logout button, and menu items by role (Timesheet and Rekap for all, Users for ADMIN only). /login page with email and password and backend error message. Placeholder pages for Timesheet, Rekap, Users. All UI text in Bahasa Indonesia. Components must call only `api` from src/api, never fetch directly.

Verification: `cd frontend; npm run build` has zero TypeScript errors. `npm run dev`, log in with seed admin and seed user (mock seed passwords: print them in a comment in mockApi.ts and tell me), confirm menus differ by role, wrong password shows "Email atau password salah", logout works. Tell me exactly what you checked.
```

---

## Fase F2 — Halaman Timesheet, Rekap, dan Users (masih mock)

```text
Read AGENTS.md and docs/API_CONTRACT.md. Phase F1 is done. Implement Phase F2 only. Use only `api` from src/api and Tailwind classes. All UI text in Bahasa Indonesia.

1. Timesheet page: table with pagination, filters date_from, date_to, project dropdown (from listProjects), and a user filter for ADMIN only. Columns: date, project, activity, duration (minutes and jam-menit), notes. "Tambah" button opens a form (date, project, activity, duration as number input in minutes, optional notes). Edit and Delete buttons only on rows owned by the logged-in user, delete with a confirmation. Show a success message after save and show backend fieldErrors under the matching field. Client-side check: duration must be a positive integer, but still display whatever error the API returns.
2. Rekap page: filters date_from, date_to, project, and user (ADMIN only). Table with entry count, total minutes, and jam-menit per user and project, plus the grand total. Empty result shows "Tidak ada data" and total 0. Show API error messages for 400 and 503.
3. Users page (ADMIN only): list users, create user form (name, email, role, initial password), edit name/role, activate/deactivate. Duplicate email error shown under the email field.
4. Loading and error states on every page. No console errors.

Verification: `npm run build` has zero errors. Walk through in the browser with mock: add entries of 90 and 30 minutes, edit first to 60, delete second, and check Rekap shows 120 then 90 then 60; try durations 0, -5, 1.5, and empty; ADMIN creates then deactivates a user and that user can no longer log in; USER cannot open /users. Tell me exactly what you checked.
```

---


## Fase 1 — Backend skeleton, database, migration, seed

```text
Read AGENTS.md and docs/PLAN.md. Implement Phase 1 only.

1. Create backend/ as a Spring Boot 3.x Maven project (Java 17) with dependencies: web, validation, data-jpa, security, flyway-core, flyway-database-postgresql, postgresql driver, springdoc-openapi-starter-webmvc-ui, test starters (spring-boot-starter-test, spring-security-test). Package: com.example.timesheet with sub-packages api, service, persistence, config.
2. application.properties reads from environment variables with defaults only for non-secret values: DB_URL (default jdbc:postgresql://localhost:5432/timesheet), DB_USER, DB_PASSWORD (no default), SERVER_PORT (default 8080), SEED_ADMIN_PASSWORD, SEED_USER_PASSWORD. Set spring.jpa.hibernate.ddl-auto=validate and spring.jpa.open-in-view=false.
3. Flyway migration V1__init.sql in src/main/resources/db/migration creating tables exactly as PRD section 4: users (id, name, email unique, password_hash, role, active, created_at, updated_at), projects (id, code unique, name, active), timesheets (id, user_id FK, project_id FK, work_date date, activity, duration_minutes integer with CHECK > 0, notes nullable, created_at, updated_at). Add indexes on timesheets(user_id, work_date) and timesheets(project_id).
4. JPA entities and Spring Data repositories for the three tables (persistence package).
5. An idempotent ApplicationRunner seed in config package: if no users exist, create 1 ADMIN (admin@example.com) and 2 USER accounts (user1@example.com, user2@example.com) with passwords from SEED_ADMIN_PASSWORD / SEED_USER_PASSWORD hashed with BCryptPasswordEncoder; if no projects exist, create 4 active projects and 1 inactive project. Use fictional data.
6. Create .env.example at repo root with fictional values for every variable above. Create backend/README-dev note only if needed; do not write the main README yet.
7. Add a PowerShell script scripts/run-backend.ps1 that loads variables from a local .env file (ignored by git) into the process and runs `mvn spring-boot:run` inside backend/. Add .gitignore entries for .env, target/, node_modules/.

Verification (run these and fix until they pass):
- In PostgreSQL create database `timesheet` (give me the exact psql command to run if you cannot).
- `cd backend; mvn -q clean package -DskipTests` succeeds.
- Start the app with scripts/run-backend.ps1: Flyway runs, seed runs, no errors. Starting it a second time does not duplicate seed data.

If you need a database password from me, ask me instead of guessing.
```

---

## Fase 2 — Autentikasi, sesi, dan User Management

```text
Read AGENTS.md and docs/PLAN.md. Phase 1 is done. Implement Phase 2 only (FR-AUTH-01, FR-AUTH-02, FR-USER-01, FR-USER-02).

Security:
- Spring Security with HttpSession (JSESSIONID cookie, HttpOnly, SameSite=Lax). CSRF disabled for the API (note this in docs as a known limitation). No CORS needed because the frontend uses a Vite proxy.
- UserDetailsService loads users from the database. On EVERY authenticated request, re-load the user by id and reject with 401 if the account no longer exists or is inactive (a OncePerRequestFilter is fine), so logout and deactivation take effect immediately.
- Unauthenticated access returns JSON 401, forbidden access returns JSON 403 (custom AuthenticationEntryPoint and AccessDeniedHandler). Permit only /api/auth/login, /v3/api-docs/**, /swagger-ui/**.

Endpoints (DTOs in api package, logic in service package, controllers thin):
- POST /api/auth/login {email, password} -> 200 with {id, name, email, role}. Same failure message for unknown email and wrong password ("Email atau password salah"), status 401. Inactive account -> 401 with message "Akun tidak aktif".
- POST /api/auth/logout -> 204, invalidates the session.
- GET /api/me -> 200 {id, name, email, role}.
- GET /api/users (ADMIN) -> list of users without password_hash.
- POST /api/users (ADMIN) {name, email, role, password} -> 201. Duplicate email -> 409. Validate email format, non-blank name, role in ADMIN/USER, password min 8 chars.
- PATCH /api/users/{id} (ADMIN) {name?, role?, active?} -> 200. Unknown id -> 404. Never allow changing email or reading password_hash.

Error format for all errors: {"status":400,"error":"Bad Request","message":"...","fieldErrors":{"field":"message"}} with a global @RestControllerAdvice. Never leak stack traces. Map: validation 400, 401, 403, 404, 409.

Verification: run the app and test with PowerShell `Invoke-RestMethod` / `curl.exe` using a WebSession: login as seed admin, create a user, duplicate email gives 409, login as seed user then call POST /api/users gives 403, deactivate an account while it holds a session and confirm its next request gives 401, logout then GET /api/me gives 401. Show me the commands and results.
```

---

## Fase 3 — Project dan CRUD Timesheet

```text
Read AGENTS.md and docs/PLAN.md. Phases 1-2 are done. Implement Phase 3 only (FR-TIME-01..04, GET /api/projects).

- GET /api/projects -> active projects only, any authenticated user.
- POST /api/timesheets {workDate "YYYY-MM-DD", projectId, activity, durationMinutes, notes?} -> 201. The owner is ALWAYS the logged-in user id from the session; ignore any userId in the body. Validate: durationMinutes must be a positive integer (reject missing, 0, negative, and decimals such as 1.5 with 400 and a field error on durationMinutes). activity non-blank. Project must exist and be active. workDate must be a valid ISO date.
- GET /api/timesheets?page=0&size=10&date_from=&date_to=&project_id=&user_id= -> paginated {items, page, size, totalItems, totalPages}. USER sees only own entries; if a USER passes user_id of someone else return 403. ADMIN sees all entries and may filter by user_id. date_from and date_to are inclusive; date_from > date_to -> 400. Each item includes user name and project code/name.
- GET /api/timesheets/{id} -> 200 for owner or ADMIN; USER opening someone else's entry -> 403; unknown id -> 404.
- PUT /api/timesheets/{id} -> owner only, same validation as create. ADMIN editing someone else's entry -> 403.
- DELETE /api/timesheets/{id} -> owner only, 204. ADMIN deleting someone else's entry -> 403.
- Permission checks live in the Service layer. Use @Transactional in services. Set updated_at on update.

Verification with PowerShell: create entries of 90 and 30 minutes, update the first to 60, delete the second, test durations empty/0/-5/1.5 (all 400), test user-vs-user and admin-vs-user access rules, test pagination and the date filters including boundary dates. Show me the commands and results.
```

---

## Fase 4 — Rekap Timesheet

```text
Read AGENTS.md and docs/PLAN.md. Phases 1-3 are done. Implement Phase 4 only (FR-REPORT-01, FR-REPORT-02).

GET /api/reports/timesheets?date_from=&date_to=&project_id=&user_id=
- Aggregate with one SQL/JPQL query (GROUP BY user and project): SUM(duration_minutes) and COUNT(*), filtered by the parameters. No in-memory summing.
- Response: {rows:[{userId, userName, projectId, projectCode, projectName, entryCount, totalMinutes, totalFormatted}], grandTotalMinutes, grandTotalFormatted, grandEntryCount}. totalFormatted looks like "1 jam 30 menit" (hours and minutes; "0 menit" when zero; "45 menit" when under an hour).
- USER always gets only own data; user_id of another user -> 403. ADMIN can see all users and filter by user_id.
- date_from and date_to inclusive; date_from > date_to -> 400.
- Empty result -> 200 with rows [] and grandTotalMinutes 0.
- If the data source is unavailable (database connection failure) return 503 with a clear message. Keep the report logic behind an interface `TimesheetReportSource` with a PostgreSQL implementation, so a MongoDB implementation can be added later for the optional CDC.

Verification: reproduce PRD section 6 "Contoh pengujian rekap" with one user, one project, one date: add 90 and 30 min -> total 120; update first to 60 -> 90; delete second -> 60. Also test filters, boundary dates, reversed range, empty result, and USER vs ADMIN access. Show me the commands and results.
```

---

## Fase 5 — Test backend dan OpenAPI

```text
Read AGENTS.md and docs/PLAN.md. Phases 1-4 are done. Implement Phase 5 only.

1. Add automated backend tests (JUnit 5, MockMvc, spring-boot-starter-test, spring-security-test). Use a separate PostgreSQL database `timesheet_test` configured through environment variables (no Docker). Use Flyway to create the schema and clean data between tests.
2. Cover: AT-01 (login ok, wrong password, inactive account, access after logout and after deactivation), AT-02 (admin create/update/deactivate user, duplicate email 409, USER role gets 403 on admin endpoints), AT-03 (CRUD; 90 accepted on create and update; empty, 0, negative, fractional rejected), AT-04 (access rules for both roles; admin cannot update/delete another user's entry), AT-05 (report example 120 -> 90 -> 60, date filters, boundary dates, reversed range, empty result).
3. Name test methods so the AT id appears, for example `at03_rejectsZeroDuration`.
4. Make OpenAPI complete: annotate controllers/DTOs so /v3/api-docs documents every endpoint with request/response schemas and status codes 200/201/204/400/401/403/404/409/503. Export the final spec to docs/openapi.json.

Verification: `cd backend; mvn clean test` passes. Fix failing tests by fixing the code only when the test reflects the PRD; otherwise fix the test. Report the summary of passed/failed tests.
```

---

## Fase 6 — Integrasi frontend ke backend asli

```text
Read AGENTS.md, docs/API_CONTRACT.md, and docs/openapi.json. Backend phases 1-5 and frontend phases F1-F2 are done. Implement the integration only.

1. Write frontend/src/api/httpApi.ts implementing the same `Api` interface as mockApi.ts using fetch with credentials "include" and JSON. Parse backend error bodies into ApiError (status, message, fieldErrors). Handle 204 responses with no body. Query params must use the contract names (date_from, date_to, project_id, user_id, page, size).
2. In src/api/index.ts choose httpApi when VITE_USE_MOCK is not "true". Set VITE_USE_MOCK=false in frontend/.env.development. Keep mockApi.ts in the repo (unused by default).
3. Global behavior: on 401 from any authenticated call, clear the user and redirect to /login.
4. Do not change page components unless a real mismatch with the backend requires it. For every mismatch, list: what the frontend expected, what the backend returned, which side you fixed and why. Prefer fixing the side that deviates from docs/API_CONTRACT.md.

Verification: start the backend (scripts/run-backend.ps1) and `npm run dev`. Repeat the full F2 walkthrough against the real backend (login both roles, CRUD with 90/30/60 duration scenario and Rekap 120 -> 90 -> 60, invalid durations, ADMIN user management and deactivation, USER blocked from /users and from other users' data, logout). Report every check with the result, and list any mismatch found.
```

---

## Fase 7 — README, dokumentasi, dan hasil acceptance test

```text
Read AGENTS.md, docs/PLAN.md, and docs/PRD.md section 6 and 7. Phases 1-7 are done. Implement Phase 8 only. Do not change application code except to fix a real bug you find; if you find one, tell me first.

1. README.md at repo root (Bahasa Indonesia): overview; exact dependency versions (read them from pom.xml, package.json, and `java -version`, `mvn -v`, `node -v`, `psql --version`); setup steps for a fresh Windows machine: create database timesheet and timesheet_test, copy .env.example to .env and fill values, run backend (migration and seed run automatically), run frontend, run backend tests, run frontend build; seed accounts (emails and the env variable names that hold their passwords, no real passwords); session mechanism (HttpSession cookie, invalidation on logout, per-request active check); environment variable table; folder structure; link to docs/openapi.json and Swagger UI URL.
2. docs/API_AND_DATA.md: API contract summary and data model summary (tables, columns, constraints).
3. docs/TESTING.md: a table for AT-01, AT-02, AT-03, AT-04, AT-05, AT-10 with columns ID, steps, expected result, actual result, status (Pass/Fail/Belum dijalankan). Fill actual results only from tests you actually ran now (run `mvn clean test` and the manual checks); mark anything you did not run as "Belum dijalankan". Do not invent results.
4. docs/DECISIONS.md: technical decisions and known limitations (CSRF disabled, no rate limiting, no refresh of session across restarts, CDC not implemented yet if that is the case).
5. docs/PROMPT_LOG.md: a template with sections per phase (original prompt, tool/model used, summary of AI output, changes I made, how I validated). Leave "model" and "changes I made" blank for me to fill.
```

---

## Fase 8 — Pemeriksaan akhir dari setup baru (AT-10)

```text
Read README.md. Simulate AT-10: act as a person with a fresh checkout. Without relying on anything not written in README.md, do the following and report each result:
1. Drop and recreate databases timesheet and timesheet_test (tell me the commands, ask me before running destructive commands).
2. Follow the README to configure .env, start the backend (migration and seed), start the frontend.
3. Run backend tests and frontend build.
4. Log in with every seed account.

Fix any README step that is wrong or missing (README only, unless there is a real bug, then tell me). Update docs/TESTING.md row AT-10 with the real result. Finish with a short checklist of what works and what does not.
```

---

## Fase 9 — CDC opsional (kerjakan terakhir, hanya setelah Fase 9 beres)

Catatan sebelum mulai: PRD meminta konfirmasi konfigurasi PostgreSQL dan MongoDB dengan lead. Logical decoding butuh `wal_level=logical` dan plugin (wal2json) di PostgreSQL, dan MongoDB harus terpasang. Karena kamu di Windows tanpa Docker, tanyakan ke lead apakah lab menyediakan keduanya sebelum membuat prompt ini jalan.

```text
Read AGENTS.md, docs/PLAN.md, and docs/PRD.md section 8 and 9. Phases 1-9 are done. Implement the optional CDC in cdc-worker/ (Python 3.12, command `python`). Backend changes are limited to the report source described below.

1. cdc-worker/: requirements.txt (psycopg2-binary, pymongo, python-dotenv), config via environment variables (.env.example with fictional values), logging that never prints credentials or session data.
2. Initial load: create a logical replication slot first (wal2json), then copy all rows of timesheets into MongoDB collection `timesheet_projection` using the timesheet id as `_id`, with fields userId, projectId, workDate, activity, durationMinutes, notes, and the source event position (LSN). Changes during the snapshot must not be lost.
3. Streaming: consume committed INSERT/UPDATE/DELETE from the slot with psycopg2 replication support and wal2json; apply them with PyMongo upsert (replace_one upsert=True) and delete_one. Rolled-back transactions must not change the projection. Only timesheet data goes through the stream; never users' passwords or sessions.
4. Checkpoint: store the last applied LSN in a MongoDB collection only AFTER the corresponding change was applied successfully. Resume from the checkpoint after restart. Applying the same event twice must not create duplicates or change the final result (idempotent, including update-then-delete order).
5. Logging: log current position, initial load status, and failures.
6. Backend: add a MongoDB implementation of TimesheetReportSource with the same response schema and access rules, switchable by environment variable REPORT_SOURCE=postgres|mongo. Resolve user and project names from PostgreSQL. Return 503 if MongoDB is unavailable or not yet synced.
7. Write docs for AT-06 to AT-09 in docs/TESTING.md with real steps, and add a section to README.md on how to run the worker. Mark any test I have not run as "Belum dijalankan".

Before writing code, list in plain text any prerequisite I must install or configure (wal_level, wal2json, MongoDB) and wait for my confirmation.
```
