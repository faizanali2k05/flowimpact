# Fitnuvio repository instructions

## Product and sources

Build Fitnuvio, a multi-tenant gym management application, from the seven specifications in docs/. README.md maps their purpose; CODEX_INITIAL_PROMPT.md describes the current implementation request. The contracts, matrices and database draft provide implementation detail. Preserve existing user changes and record material design changes with their reasons.

## Architecture constraints

- Use Next.js and TypeScript for the frontend; Python, Django and DRF for domain logic; PostgreSQL for durable data; Celery and Redis for jobs; Docker Compose and Caddy for VPS hosting.
- Keep payment, entitlement, booking and commission rules in the backend. Use parameterized ORM/SQL, transactions and integer minor units.
- Tenant and branch authorization applies to lists, objects, actions, reports, files and background work. Runtime database credentials cannot own tables, be superuser or have BYPASSRLS.
- Browser sessions use secure cookies and CSRF. Require MFA for privileged access. Private member responses cannot enter shared page or data caches.
- Treat database/schema.sql as a logical draft. Implement reviewed Django migrations; do not apply two competing schema creation paths.
- Use a durable outbox and idempotency for financial/reservation effects. Private uploads and offsite backups must remain private.

## Delivery standards

- Build complete journeys with working APIs and real persistence. Do not mark static screens, dummy counters or unimplemented buttons as complete features.
- Keep R1/R2 scope and R3 integration prerequisites explicit. Include useful loading, empty, validation, conflict, denied and success states.
- Use PostgreSQL and a nonowner role for isolation/concurrency tests. Check the core browser journeys, generated API contract and meaningful domain behavior.
- Do not invent successful builds, tests, provider connections or deployment evidence. Record exact checks and real blockers.
- Keep a concise PROGRESS.md for resumable work. Finish and verify the current slice before adding more scope.
- Secrets stay in untracked private configuration. Use synthetic demo records and sandbox adapters. Production deployment uses the user's authorized target and actual credentials.
