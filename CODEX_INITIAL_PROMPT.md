# Initial Codex implementation prompt

Paste the following prompt into Codex with this folder opened as the project workspace. If using an existing repository, copy this pack into it without replacing existing application source or repository instructions blindly.

---

Build **Fitnuvio**, a complete multi-tenant gym management web application, using the specification and reference files already in this repository. The deployment target is my own Linux VPS using Docker Compose and Caddy.

Read `AGENTS.md`, `README.md`, and the seven files in `docs/` once to understand the scope. Then inspect the relevant machine-readable files in `contracts/`, `database/`, and `matrices/`. Preserve any existing source and user changes. Treat the specs as the proposed product baseline, and document any necessary consistency correction instead of silently changing the architecture.

Use this stack:
- Frontend: Next.js 16, TypeScript, Tailwind CSS, accessible reusable components, React Hook Form, Zod, and TanStack Query where useful.
- Backend: Python 3.13, Django 5.2 LTS, Django REST Framework, and an OpenAPI generation/validation workflow.
- Data and jobs: PostgreSQL 17, Celery and Redis, with a durable database outbox.
- Hosting: Docker Compose, Caddy, secure environment configuration, and private object storage for uploaded files and offsite backups.

Check current supported patches and dependency compatibility, create real lockfiles, and retain the documented major-version baseline unless a demonstrated compatibility/security issue requires a documented change. Keep core services on the VPS as designed. Put authoritative business rules in Django, not duplicated frontend or automation workflows.

**Implement the application, not only a plan.** Work through R1 and then R2 in dependency order. Start with runnable project foundations and tenant-safe authentication, then deliver this first complete journey: owner invitation -> member registration -> purchased plan -> invoice -> partial payment -> receipt -> QR/manual checkin. After verifying it, continue with schedules/bookings, session credits, cash close, reminders, leads, imports/exports, reports and member self-service. Then implement staff shifts/leave, commissions/payroll export, expenses, POS/inventory, equipment maintenance and trainer/coaching workflows from the R2 requirements. Keep R3 country/provider/hardware/AI adapters explicit and accurately mark external prerequisites.

Use the proposed repository layout `apps/web`, `apps/api`, `packages/api-client`, `infra`, `docs`, and `tests`. The included infra files are templates: adapt them to the actual application, implement required health endpoints, generate development Compose configuration, and preserve an explicit production configuration. Implement the logical schema with Django migrations instead of applying the draft SQL alongside ORM table creation.

Build a polished, practical operations UI with clear navigation, visible gym/branch context, fast member search, readable tables and money amounts, accessible forms and responsive member screens. Use consistent typography and restrained color. Every visible action must work or be clearly identified as unavailable; do not substitute fake statistics or static demo interactions for implemented flows. Synthetic seed records must be labeled development-only and include at least two tenants for isolation checks.

Enforce tenant/branch/assignment/self permissions on every server path, including files and background jobs. Use nonowner non-superuser database roles and tested row policies. Keep privileged MFA, secure sessions, CSRF, expiring invitations and private no-store responses. Financial amounts use integer minor units; allocations/refunds and last-seat booking/stock operations use transactions, idempotency and appropriate locking. Posted financial history is corrected through audited adjustments. Queue messages must not be the only durable record of work.

Run relevant lint, type, API/schema, PostgreSQL authorization/concurrency and core browser tests as the implementation makes them runnable. Test partial payment, repeated payment requests, refund limits, last-seat contention, expired/frozen attendance, cash reconciliation and cross-tenant/private-file access. Do not claim a check passed unless it actually ran. If a tool or external credential is unavailable, continue independent local work and state the precise remaining check. Do not weaken isolation or replace PostgreSQL with SQLite to get tests to pass.

Create exact local setup/run/seed/test commands, environment examples with no real secrets, Docker build instructions, migration/rollback notes and backup/restore instructions. Keep `PROGRESS.md` updated with implemented requirement IDs, executed checks, unresolved blockers and the next runnable step so work can resume reliably.

Use reasonable documented defaults for reversible implementation details and keep moving. Ask only when missing information materially blocks a correct choice. Never fabricate provider accounts, purchased domains, approvals or production deployment. Complete and verify each milestone before proceeding; at the end report what works, the exact checks executed, how to run it, and what genuinely remains.

---

Prompt design references: official OpenAI documentation links are in references/official_sources.txt. This is an original project prompt, not a guarantee that one session or one model invocation completes every milestone.
