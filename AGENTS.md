# AGENTS — Timesheet Project Rules

## Environment
- Windows 11 native. No Docker, no WSL.
- Use PowerShell commands only.
- Installed toolchain: JDK 17, Maven 3.9, Node 24 + npm, PostgreSQL (native), Python 3.12 (command is `python`, not `python3`), Git.

## Stack
- Backend: Java 17 + Spring Boot 3.x (Maven).
- Layers: Presentation/API (controller + DTO), Service/Logic, Persistence (JPA entity + repository).
- Frontend: React + TypeScript with Vite.
- Database: PostgreSQL.
- Migrations: Flyway.

## Repo layout
- backend/, frontend/, docs/, cdc-worker/ (optional, last).

## Secrets & config
- Never hardcode secrets. All configuration via environment variables.
- Provide fictional example values in `.env.example`.

## API errors
- Never return stack traces, credentials, or other users' data in API errors.

## Working method
- Work in small steps. After each step, run the build or test command and fix errors before moving on.
- Do not change files outside the scope of the current task.
- Only implement what is in docs/PRD.md.
- Out of scope: approval, payroll, calendar, HR integration, SSO, production deployment, daily hour limits.
- CDC (PostgreSQL → MongoDB) is optional and done last, only when explicitly requested.