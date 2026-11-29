# PLAN — Timesheet Project Implementation

Source of truth: docs/PRD.md

## Phases

| Phase | Name | Scope |
|-------|------|-------|
| 1 | Backend skeleton + DB | Spring Boot 3.x + Java 17 Maven project, PostgreSQL connection, Flyway baseline migrations, application config via environment variables |
| 2 | Auth + users | Spring Security HttpSession cookie, BCrypt password hashing, login/logout, /api/me, user CRUD (admin only), re-check user from DB on every request so deactivation takes effect immediately |
| 3 | Projects + timesheets | Project seed, timesheet CRUD (own entries for User; read-only cross-user for Admin), pagination and filters |
| 4 | Reports | Rekap timesheet: entry count and total duration per user/project, minutes + hh:mm format, date/project/user filters |
| 5 | Backend tests + OpenAPI | Unit/integration tests, OpenAPI documentation of request/response schemas |
| 6 | Frontend skeleton + auth | Vite + React + TypeScript, login page, dev proxy to /api, session cookie handling |
| 7 | Frontend features | Users, projects, timesheets, reports UI |
| 8 | Docs + acceptance tests | README, acceptance test evidence for AT-01..AT-05 and AT-10 |
| 9 | Final check | Full backend build + test run, frontend build, PRD compliance review |

## Final API contract (from PRD section 5)

| Method | Path | Role | Request | Response | Status codes |
|--------|------|------|---------|----------|--------------|
| POST | /api/auth/login | Unauthenticated | email, password | Authenticated user identity + role | 200, 400, 401 |
| POST | /api/auth/logout | Authenticated | — | — | 204, 401 |
| GET | /api/me | Authenticated | — | Current user id, name, email, role | 200, 401 |
| GET | /api/users | Admin | — | List of users (id, name, email, role, active, timestamps) | 200, 403 |
| POST | /api/users | Admin | name, email, role, password | Created user (without password_hash) | 201, 400, 403, 409 |
| PATCH | /api/users/{id} | Admin | name, role, active | Updated user | 200, 400, 403, 404 |
| GET | /api/projects | Authenticated | — | List of active projects (id, code, name) | 200, 401 |
| GET | /api/timesheets | Authenticated | date_from, date_to, project_id, page, size | Paginated timesheets (own for User; all readable for Admin) | 200, 400, 401 |
| POST | /api/timesheets | Authenticated | work_date, project_id, activity, duration_minutes, notes | Created timesheet | 201, 400, 401 |
| GET | /api/timesheets/{id} | Authenticated | — | Timesheet detail (owner or Admin read) | 200, 401, 403, 404 |
| PUT | /api/timesheets/{id} | Owner | work_date, project_id, activity, duration_minutes, notes | Updated timesheet | 200, 400, 401, 403, 404 |
| DELETE | /api/timesheets/{id} | Owner | — | — | 204, 401, 403, 404 |
| GET | /api/reports/timesheets | Authenticated (self; Admin may filter by user) | user_id (Admin only), date_from, date_to, project_id | Summary per user/project: entry count, total minutes, hh:mm | 200, 400, 401, 403, 503 |

Status code semantics per PRD §5: `200` for read/login/update, `201` for new resource, `204` for delete/logout, `400` for invalid input, `401` unauthenticated, `403` forbidden, `404` not found, `409` email conflict, `503` report source unavailable.

## Data model summary (from PRD section 4)

| Table | Key columns | Rules |
|-------|-------------|-------|
| users | id, name, email, password_hash, role, active, created_at, updated_at | Email unique. Password hashed with framework auth library (BCrypt). |
| projects | id, code, name, active | Code unique. Seed data. User selects an active project when filling a timesheet. |
| timesheets | id, user_id, project_id, work_date, activity, duration_minutes, notes, created_at, updated_at | FK to users and projects. duration_minutes must be a positive integer on add and update. |

Additional data rules:
- `work_date` format is `YYYY-MM-DD`. Filters `date_from` and `date_to` are inclusive. Reject request if `date_from` > `date_to`.
- Report computes `SUM(duration_minutes)` for entries matching filter and access rights, then converts the total to hours-minutes format. If no entries, show total 0 and empty list.

## Decisions

- **Session:** Spring Security HttpSession cookie (no JWT, no SSO).
- **Password hashing:** BCrypt.
- **User re-check:** User is re-fetched from the DB on every request, so deactivation takes effect immediately.
- **Frontend proxy:** Vite dev server proxies `/api` to the backend.
- **Migrations:** Flyway versioned SQL migrations.
- **Seed:** Idempotent seed (re-runnable; creates seed users and projects without duplicating).
