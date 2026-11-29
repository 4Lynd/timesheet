# API Contract — Timesheet Project

This document is the exact contract that **both the mock frontend and the real backend must follow**. It is derived from docs/PRD.md sections 4 and 5 and docs/PLAN.md. No application code is defined here; this is the specification only.

Source of truth: docs/PRD.md

---

## 1. Conventions

| Item | Rule |
|------|------|
| Base path | All endpoints are prefixed with `/api` |
| Data format | JSON |
| Field naming | `camelCase` in all request and response bodies |
| Date format | `"YYYY-MM-DD"` (ISO date string, no time component) |
| Authentication | Spring Security `HttpSession` cookie (no JWT, no SSO) |
| Passwords | `password_hash`/`password` is **never** returned in any response body |
| Error language | Error messages are in Indonesian (exact strings specified below) |


## 2. Shared Objects

### 2.1 User object (response only)

```json
{
  "id": 1,
  "name": "Budi Santoso",
  "email": "budi@example.com",
  "role": "ADMIN",
  "active": true
}
```

| Field | Type | Description |
|-------|------|-------------|
| id | Integer | User primary key |
| name | String | Full name |
| email | String | Unique email address |
| role | String | `"ADMIN"` or `"USER"` |
| active | Boolean | Account active status |

Login, `GET /api/me`, and `GET/POST/PATCH /api/users` responses **never** contain a password field.

### 2.2 Error format (every error response)

```json
{
  "status": 400,
  "error": "Bad Request",
  "message": "Deskripsi kesalahan dalam bahasa Indonesia",
  "fieldErrors": {
    "durationMinutes": "Durasi harus bilangan bulat positif"
  }
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| status | Integer | Yes | HTTP status code |
| error | String | Yes | HTTP status reason phrase |
| message | String | Yes | Human-readable error message in Indonesian |
| fieldErrors | Object | No | Map of field name to validation message; only present for `400` validation failures |

`fieldErrors` keys use camelCase (e.g. `durationMinutes`, `workDate`, `email`).

### 2.3 Timesheet object (response)

```json
{
  "id": 10,
  "userId": 3,
  "userName": "Budi Santoso",
  "projectId": 2,
  "projectCode": "PROJ-A",
  "projectName": "Website Perusahaan",
  "workDate": "2026-01-15",
  "activity": "Pengembangan fitur",
  "durationMinutes": 90,
  "notes": "Selesai tepat waktu"
}
```

| Field | Type | Description |
|-------|------|-------------|
| id | Integer | Timesheet primary key |
| userId | Integer | Owner user id |
| userName | String | Owner user name (denormalized) |
| projectId | Integer | Project primary key |
| projectCode | String | Project code (denormalized) |
| projectName | String | Project name (denormalized) |
| workDate | String | `"YYYY-MM-DD"` |
| activity | String | Activity description |
| durationMinutes | Integer | Positive duration in minutes |
| notes | String \| null | Optional notes |

### 2.4 Timesheet create / update request body

```json
{
  "workDate": "2026-01-15",
  "projectId": 2,
  "activity": "Pengembangan fitur",
  "durationMinutes": 90,
  "notes": "Selesai tepat waktu"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| workDate | String | Yes | `"YYYY-MM-DD"` |
| projectId | Integer | Yes | Must reference an active project |
| activity | String | Yes | Activity description |
| durationMinutes | Integer | Yes | Must be a positive integer |
| notes | String | No | Optional notes |

`notes` is optional and may be omitted or `null`.

### 2.5 Paginated list response

```json
{
  "items": [ /* array of timesheet objects */ ],
  "page": 0,
  "size": 20,
  "totalItems": 45,
  "totalPages": 3
}
```

Query parameters for `GET /api/timesheets`:

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| page | Integer | 0 | 0-based page number |
| size | Integer | 20 | Page size |
| date_from | String | — | Inclusive start date `"YYYY-MM-DD"` |
| date_to | String | — | Inclusive end date `"YYYY-MM-DD"` |
| project_id | Integer | — | Filter by project |
| user_id | Integer | — | **Admin only**; filter by user (USER supplying this gets 403) |

### 2.6 Report response

```json
{
  "rows": [
    {
      "userId": 3,
      "userName": "Budi Santoso",
      "projectId": 2,
      "projectCode": "PROJ-A",
      "projectName": "Website Perusahaan",
      "entryCount": 2,
      "totalMinutes": 120,
      "totalFormatted": "2 jam 0 menit"
    }
  ],
  "grandTotalMinutes": 120,
  "grandTotalFormatted": "2 jam 0 menit",
  "grandEntryCount": 2
}
```

| Field | Type | Description |
|-------|------|-------------|
| rows | Array | One row per (user, project) combination matching filters and access rights |
| rows[].userId | Integer | User id |
| rows[].userName | String | User name |
| rows[].projectId | Integer | Project id |
| rows[].projectCode | String | Project code |
| rows[].projectName | String | Project name |
| rows[].entryCount | Integer | Number of timesheet entries in group |
| rows[].totalMinutes | Integer | `SUM(durationMinutes)` in group |
| rows[].totalFormatted | String | Human-readable duration (examples below) |
| grandTotalMinutes | Integer | Sum of all `totalMinutes` |
| grandTotalFormatted | String | Human-readable grand total |
| grandEntryCount | Integer | Total number of entries across all rows |

`totalFormatted` examples:
- `120` → `"2 jam 0 menit"`
- `90` → `"1 jam 30 menit"`
- `45` → `"45 menit"`
- `0` → `"0 menit"`

Query parameters for `GET /api/reports/timesheets`:

| Param | Type | Description |
|-------|------|-------------|
| user_id | Integer | **Admin only**; filter by specific user. USER supplying this gets 403. |
| date_from | String | Inclusive start date `"YYYY-MM-DD"` |
| date_to | String | Inclusive end date `"YYYY-MM-DD"` |
| project_id | Integer | Filter by project |

If no entries match: `rows` is `[]`, `grandTotalMinutes` is `0`, `grandTotalFormatted` is `"0 menit"`, `grandEntryCount` is `0`.

## 3. Exact Indonesian Messages

These strings must be used verbatim:

| Situation | Message |
|-----------|---------|
| Login failure (unknown email **or** wrong password — same message for both) | `"Email atau password salah"` |
| Inactive account (login or any request after deactivation) | `"Akun tidak aktif"` |
| Duplicate email on user creation | `"Email sudah terdaftar"` |

## 4. Endpoint Contracts

### 4.1 POST /api/auth/login — Login

| Attribute | Value |
|-----------|-------|
| Role | Unauthenticated (public) |
| Request body | `{ "email": "string", "password": "string" }` |
| Success | `200` + User object |
| Errors | `400` missing/invalid email or password<br>`401` `"Email atau password salah"` (unknown email or wrong password — identical message)<br>`401` `"Akun tidak aktif"` (account inactive) |

Notes:
- The same failure message is used for unknown email and wrong password (FR-AUTH-01).
- On success, the session is established via HttpSession cookie. The response body is the User object (no password).

### 4.2 POST /api/auth/logout — Logout

| Attribute | Value |
|-----------|-------|
| Role | Authenticated |
| Request body | None |
| Success | `204` (no content) |
| Errors | `401` not authenticated |

### 4.3 GET /api/me — Current user identity

| Attribute | Value |
|-----------|-------|
| Role | Authenticated |
| Request | None |
| Success | `200` + User object |
| Errors | `401` not authenticated |

Notes: The user is re-fetched from the DB on every request, so deactivation takes effect immediately.

### 4.4 GET /api/users — List users

| Attribute | Value |
|-----------|-------|
| Role | Admin |
| Request | None |
| Success | `200` + array of User objects |
| Errors | `401` not authenticated<br>`403` user is not Admin |

### 4.5 POST /api/users — Create user

| Attribute | Value |
|-----------|-------|
| Role | Admin |
| Request body | `{ "name": "string", "email": "string", "role": "ADMIN\|USER", "password": "string" }` |
| Success | `201` + User object (without password) |
| Errors | `400` missing/invalid fields<br>`401` not authenticated<br>`403` user is not Admin<br>`409` `"Email sudah terdaftar"` |

### 4.6 PATCH /api/users/{id} — Update user

| Attribute | Value |
|-----------|-------|
| Role | Admin |
| Request body | `{ "name"?: "string", "role"?: "ADMIN\|USER", "active"?: boolean }` |
| Success | `200` + updated User object |
| Errors | `400` missing/invalid fields<br>`401` not authenticated<br>`403` user is not Admin<br>`404` user not found |

Notes: Admin may change name, role, or active status. Timesheets remain linked to a deactivated account.

### 4.7 GET /api/projects — List active projects

| Attribute | Value |
|-----------|-------|
| Role | Authenticated |
| Request | None |
| Success | `200` + array of `{ "id": int, "code": "string", "name": "string" }` (active projects only) |
| Errors | `401` not authenticated |


### 4.8 GET /api/timesheets — List timesheets (paginated)

| Attribute | Value |
|-----------|-------|
| Role | Authenticated |
| Query params | `page`, `size`, `date_from`, `date_to`, `project_id`, `user_id` (Admin only) |
| Success | `200` + Paginated list response |
| Errors | `400` invalid pagination, `date_from > date_to`, invalid dates<br>`401` not authenticated<br>`403` USER supplied `user_id` |

Access rules:
- **User**: sees only their own entries (owner id from session).
- **Admin**: sees all entries; may filter by `user_id`.

### 4.9 POST /api/timesheets — Create timesheet

| Attribute | Value |
|-----------|-------|
| Role | Authenticated |
| Request body | Timesheet create body (`workDate`, `projectId`, `activity`, `durationMinutes`, `notes?`) |
| Success | `201` + created Timesheet object |
| Errors | `400` validation failure (see business rules)<br>`401` not authenticated |

Rules:
- Owner is always set from the session (never from request body).
- `projectId` must reference an active project.
- `durationMinutes` must be a positive integer.

### 4.10 GET /api/timesheets/{id} — Get timesheet detail

| Attribute | Value |
|-----------|-------|
| Role | Authenticated |
| Path param | `id` (timesheet id) |
| Success | `200` + Timesheet object |
| Errors | `401` not authenticated<br>`403` User requesting another user's entry<br>`404` timesheet not found |

Access rules:
- **User**: may read only their own entries; other users' entries → 403.
- **Admin**: may read any entry.

### 4.11 PUT /api/timesheets/{id} — Update timesheet

| Attribute | Value |
|-----------|-------|
| Role | Owner (the entry's owner) |
| Path param | `id` (timesheet id) |
| Request body | Timesheet update body (`workDate`, `projectId`, `activity`, `durationMinutes`, `notes?`) |
| Success | `200` + updated Timesheet object |
| Errors | `400` validation failure<br>`401` not authenticated<br>`403` requester is not the owner (Admin also gets 403 on another user's entry)<br>`404` timesheet not found |

Rules:
- Only the entry owner may update. Admin is **not** allowed to update another user's entry (403).
- `projectId` must reference an active project.
- `durationMinutes` must be a positive integer.

### 4.12 DELETE /api/timesheets/{id} — Delete timesheet

| Attribute | Value |
|-----------|-------|
| Role | Owner (the entry's owner) |
| Path param | `id` (timesheet id) |
| Request body | None |
| Success | `204` (no content) |
| Errors | `401` not authenticated<br>`403` requester is not the owner (Admin also gets 403 on another user's entry)<br>`404` timesheet not found |

Rules:
- Only the entry owner may delete. Admin is **not** allowed to delete another user's entry (403).

### 4.13 GET /api/reports/timesheets — Report / rekap

| Attribute | Value |
|-----------|-------|
| Role | Authenticated |
| Query params | `user_id` (Admin only), `date_from`, `date_to`, `project_id` |
| Success | `200` + Report response |
| Errors | `400` invalid dates, `date_from > date_to`<br>`401` not authenticated<br>`403` USER supplied `user_id`<br>`503` report source unavailable or not ready |

Access rules:
- **User**: sees only their own data (ignores/suppresses `user_id`; supplying it → 403).
- **Admin**: may filter by `user_id`, `date_from`, `date_to`, `project_id`.
- Date filters are inclusive.
- `date_from > date_to` → `400`.

## 5. Business Rules

1. **durationMinutes**: must be a positive integer. Empty, `0`, negative, and fractional values are rejected with `400` (FR-TIME-01/03, AT-03).
2. **Owner from session**: when creating a timesheet, the owner id comes from the login session, never from the request body (PRD §2).
3. **PUT/DELETE ownership**: only the entry owner may update or delete. Admin receives `403` on another user's entry (PRD §2, AT-04).
4. **USER and user_id**: a USER supplying `user_id` (reports or timesheet list filter) receives `403` (PRD §2, FR-REPORT-02).
5. **Date range**: `date_from > date_to` → `400` (PRD §4).
6. **Inclusive date filters**: `date_from` and `date_to` are inclusive (PRD §4).
7. **Inactive project**: cannot be used when creating or updating a timesheet → `400` (PRD §4).
8. **No passwords in responses**: `password_hash`/`password` is never returned (PRD §5).
9. **Error messages**: never return stack traces, credentials, or other users' data (PRD §5, AGENTS.md).
10. **Empty report**: no entries → `rows: []`, `grandTotalMinutes: 0`, `grandTotalFormatted: "0 menit"`, `grandEntryCount: 0` (PRD §4).

## 6. Status Code Semantics (PRD §5)

| Code | Meaning |
|------|---------|
| 200 | Read, login, or update successful |
| 201 | New resource created |
| 204 | Delete or logout successful (no content) |
| 400 | Invalid input / validation failure |
| 401 | Unauthenticated |
| 403 | Forbidden (insufficient role or not the owner) |
| 404 | Resource not found |
| 409 | Email conflict (duplicate) |
| 503 | Report source unavailable or not ready |

