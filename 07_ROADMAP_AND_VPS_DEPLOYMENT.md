# Fitnuvio Implementation Roadmap and VPS Deployment

Version 1.1 | 16 October 2026 | Proposed implementation baseline

Fitnuvio is the selected working brand for this documentation pack. Domain availability does not establish ownership, Instagram availability or trademark clearance. This document is part of the seven-document specification in docs/. Read it with the machine-readable contracts and matrices.

## Delivery plan and change control

Deliver complete operational journeys in increments. The product owner decides policy and accepts behavior; the technical lead owns architecture and security; frontend/backend engineers own implementation; QA owns independent evidence; operations owns deployment and recovery. One person may fill several roles, but decisions and acceptance must remain explicit.

### Milestones and dependencies

| Milestone | Work | Exit evidence |
| --- | --- | --- |
| M0 Policy and discovery | Interview pilot gyms confirm plans refunds cash handling and staff rules | Decision log and representative import samples |
| M1 Foundation | Repository CI images identity tenant isolation permissions and database migrations | Cross tenant tests and staging deployment |
| M2 Core operations | Member plan membership invoice payment receipt checkin | Full join collect attend journey |
| M3 Scheduling and visibility | Booking credits reminders leads reports and cash close | Concurrency test and reconciled operating day |
| M4 Pilot release | Imports training export backup restore and monitoring | Signed pilot evidence and resolved severe bugs |
| M5 Complete operations | Staff pay inputs POS inventory expenses maintenance and coaching | R2 acceptance scenarios |
| M6 Expansion | Country adapter hardware localization and selected AI | Provider and operational readiness |

Do not commit calendar estimates before team size, existing code and integration requirements are known. M1 is a dependency of M2; full money correctness precedes automated payments; R1 operations precede AI expansion. A solo builder should reduce simultaneous work rather than skip authorization or restore checks.

### Initial backlog slices

Slice one is owner invitation and branch registration with access tests. Slice two is member plus purchased plan snapshot. Slice three is invoice partial cash payment and receipt. Slice four is checkin plus override audit. Slice five is occurrence plus last seat booking. Slice six is outbox driven reminder. Slice seven is cash close and reconciled report. Slice eight is import dry run and owner export. Each slice includes frontend API domain transaction permissions and acceptance evidence.

### Risks and mitigations

| Risk | Impact | Response and owner |
| --- | --- | --- |
| Everything requested at launch | Slow feedback and unfinished workflows | Product owner enforces R1 acceptance scope |
| Ambiguous gym policies | Rework and incorrect entitlements | Product owner approves versioned policy defaults |
| Local gateway eligibility | Payment integration cannot go live | Integration owner verifies merchant country early |
| Low VPS resources | Failed builds or latency spikes | Operations builds in CI and measures headroom |
| Tenant context error | Data disclosure | Technical lead requires nonowner RLS and adversarial tests |
| Duplicate money events | Wrong balances | Backend owner uses atomic idempotency and reconciliation |
| Missing offsite backup | Irrecoverable server loss | Operations monitors backup and practices restore |
| Poor source spreadsheet | Wrong balances and expiries | Migration owner uses preview rejection report and signoff |
| Broad health data collection | Avoidable privacy exposure | Product owner minimizes scope and restricts access |

### Change control

Each change request records problem, requested behavior, affected FR IDs, data/API/permission effects, migration plan, tests, cost or time impact and decision. A proposed scope change is not approved merely because it was added to a backlog. Update the document version and changelog when accepted. Keep a review owner and date for every policy exception.

### Release record

Record release ID, commit, API/schema contract version, immutable image digests, migration identifiers, test evidence, backup identifier, operator, start/end time and observed result. Releasing application code does not automatically approve destructive database rollback.

## VPS and Docker operations

The deployment folder contains templates for the architecture in this handbook. They expect built API and web images from application source. They are not a running gym app. Read infra/README.txt before using the configuration. The templates contain explicit placeholders and require a domain and private environment files.

### Service topology

Caddy receives public HTTPS. Requests under /api/v1 and /staff-admin go to Django; /static goes to collected backend static assets; all other browser routes go to Next.js. Health endpoints live under /internal and are blocked at the public proxy. PostgreSQL Redis API and workers do not publish host ports. Web and API join the private network plus an egress network so they can contact approved external providers. Caddy joins the public and private networks.

Persistent Docker volumes hold PostgreSQL data, Redis broker AOF, collected static assets and Caddy TLS state. Member uploads and backup archives are stored offsite. No public /media route is configured. The static volume must never contain user uploaded private files.

### Host prerequisites

Use a supported Linux distribution such as Ubuntu 24.04 LTS and the current supported Docker Engine and Compose v2 packages from official instructions. Create a dedicated deployment account, restrict SSH using keys and trusted source addresses, enable unattended security patches under a maintenance policy, configure time synchronization and monitor free disk. Do not run a remote install script blindly from this document.

Point an owned domain's A/AAAA records to the actual VPS; omit AAAA if IPv6 is not configured. Only 80/443 are public to Caddy. Review the Docker firewall interaction and do not publish database or broker ports. Automatic HTTPS requires reachable DNS/ports and persistent Caddy state. [S8 S13 S14]

### Bootstrap sequence

1. Build tested API and web images in CI and record digests. Set API_IMAGE WEB_IMAGE POSTGRES_IMAGE REDIS_IMAGE and CADDY_IMAGE in the Compose .env with actual immutable references.
2. Copy deployment templates to a protected release directory. Create secrets/api.env secrets/migration.env secrets/postgres_password and the external backup credentials using the examples. Protect them with mode 600 and do not commit them.
3. Run Docker Compose config quiet validation. Start only the database and broker. Bootstrap a non superuser migration owner and a distinct nonowner runtime role using the documented DBA procedure. Database bootstrap credentials never go into api.env.
4. Run the migration profile with the migration owner credential. Create framework tables, custom user tables and tenant domain migrations. Apply runtime grants and row policies through reviewed migrations. Collect static into its dedicated volume.
5. Start API web worker scheduler and Caddy. Verify container health, public sign in, CSRF behavior, tenant selection, sample collection and file authorization using synthetic data.
6. Configure offsite backup and perform a clean restore before importing a real gym. Record the deployment version and operator acceptance.

The database role bootstrap is intentionally not automated from untrusted environment values. Runtime role is LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS, has CONNECT and schema USAGE plus explicitly required DML rights, and does not own tables. Migration owner owns application schema and tables and is unavailable to runtime containers.

### Release procedure

Validate configuration, take and confirm a fresh backup, pull immutable images, run additive migrations once, collect static, restart compatible application services, and run smoke tests. Keep the previous release environment references and images. infra/scripts/deploy.sh checks required files and provides a reference sequence; it requires a successful BACKUP_COMMAND and an implemented smoke command. Execute it first in staging.

### Rollback

For a compatible schema, restore the previous API/web image references and redeploy app services. Retain the current database. If migrations were destructive or the old code is incompatible, stop writes and follow an explicitly reviewed repair or restore plan. A database restore can remove new legitimate transactions; communicate the cutoff and reconcile provider events before reopening.

### Capacity and availability

Compose is appropriate for one VPS but does not provide multi host failover. A restart policy does not replace backups. Build on CI, constrain resources and tune concurrency using actual measurements. Move the database or workers when evidence justifies it; no Kubernetes cluster is required for the initial workload. [S14]

## Backup and recovery

The proposed pilot objective is recovery to within 24 hours of data and restoration within four hours after server loss. These are planning targets requiring a successful drill. For higher money volume, introduce WAL archiving and point in time recovery with a separately tested PostgreSQL backup tool rather than claiming that a nightly dump provides near zero data loss.

### Backup scope

Back up the database with a privileged dedicated backup identity so row policies do not silently omit other tenants. Back up private files, configuration templates, release image digests, encryption key custody instructions, scheduled task definitions and restore documentation. Do not store the only encryption key or the only copy of files on the same VPS as the database. [S6 S15]

### Proposed backup schedule

Take an encrypted PostgreSQL custom format dump nightly and before a release. Transfer it to private offsite storage and verify the uploaded object. Keep 14 daily and eight weekly copies as a proposed operational starting policy; country/customer requirements may change it. Object storage files need versioning or independent backup. Alert when the latest verified database backup is older than 26 hours.

infra/scripts/backup-db.sh creates a custom format archive, checks its table of contents, encrypts it with age and uploads it through a preconfigured rclone remote. It uses PGPASSFILE and never prints a database password. The included example is a database backup only; private file backup and key recovery remain separate tasks. Do not call a dump listing check a full restore test.

### Clean restore drill

1. Provision an isolated restore database with the same PostgreSQL major version and correct role ownership. Do not overwrite production to test restore.
2. Retrieve the selected encrypted archive and decrypt using the authorized recovery identity. Verify checksum against the backup log.
3. Restore roles/ownership as planned and run pg_restore with exit on error. Apply application grants and check RLS policies and runtime role attributes.
4. Restore compatible private files and configuration, start the exact matching application images, and reconcile tenant counts, invoice balances, payment totals, recent attendance and sample file checksums.
5. Test login, two tenant isolation and a synthetic collection without sending real notifications. Record actual recovery point, elapsed restore time, errors and responsible operator.

The included restore script refuses to run without explicit isolated-target acknowledgement. It does not drop or clean an existing database automatically. Production restoration requires a separately reviewed change window and customer reconciliation plan.

### Monitoring and alerting

Monitor public availability from outside the VPS, API latency/error rate, database connectivity/connections, disk space, worker heartbeat, oldest outbox event, message failures, backup freshness and certificate expiry. Log structured request and correlation IDs with tenant IDs only where authorized. Redact secrets and sensitive member fields. Keep logs bounded and rotate them so a failure cannot fill the disk.

### Incident procedure

For a suspected disclosure, disable the affected path, revoke relevant sessions/keys, preserve redacted evidence, establish tenant scope and follow the applicable notification obligations. For financial inconsistency, stop the affected write flow, reconcile immutable receipts/provider references, and correct by adjustment. For full VPS loss, provision a clean host, restore data/configuration/images, validate isolation and reconciliation, then switch traffic. Record the timeline and corrective actions.

### Routine operations

Daily check backup status, failed jobs and payment discrepancies. Weekly review disk/latency trends and unresolved operational exceptions. Monthly practice a clean restore, review permissions and patch dependencies/images. Before a country launch, review integration and retention assumptions. Assign a named primary and backup operator; do not leave recovery knowledge only in one developer's memory.

## Developer handover and decisions

The pack is a design baseline for implementation. Keep the application source and these documents in one repository when development begins. Do not interpret the presence of a Dockerfile as proof that missing backend/frontend source exists. Application images, database migrations and provider credentials are future implementation artifacts.

### Suggested repository layout

Use apps/web for Next.js, apps/api for Django, packages/api-client for generated TypeScript types, infra for reviewed deployment configuration, docs for this pack and tests for shared fixtures/end to end scenarios. Backend domain apps are accounts tenants members memberships billing scheduling attendance staff inventory facilities coaching communication and reporting. Avoid circular imports by having a service layer and explicit events.

### Local developer workflow

Install locked Node/Python tools, start local PostgreSQL/Redis, apply migrations with a developer owner account, seed synthetic tenant fixtures, generate the OpenAPI schema and client types, then start web and API through the same origin development proxy. Production cookies remain secure while development settings use explicit local origins. Never share production secrets or import full medical data into a laptop environment.

### Continuous integration

Run formatting/lint/type checks, domain/API/PostgreSQL isolation tests, OpenAPI validation and generated client drift check, browser core journeys and image/dependency scan. Build once per release, tag with commit and record image digest. Deploy to staging with separate secrets and databases. Run migration and restore checks before approval. Keep provider sandboxes separate from real payment accounts.

### Open decisions

| Decision | Proposed baseline | Owner before release |
| --- | --- | --- |
| Final brand | Fitnuvio working name only | Product owner after current domain handle and trademark checks |
| Initial country and language | Pakistan English with Urdu roadmap | Product owner |
| Membership grace and freeze | Versioned policy seven day platform grace proposal | Gym/product owner |
| Financial tax rounding | Line level integer minor unit policy | Finance owner and country reviewer |
| Refund and cash approval limits | Explicit per role thresholds | Gym owner |
| Privacy and retention | Data minimization and country specific review | Product owner with qualified review |
| VPS capacity and domain | 4 vCPU 8 GB proposed start actual provider unknown | Operations owner |
| File and backup provider | Private offsite S3 compatible storage | Operations owner |
| Payments and WhatsApp | Manual collection then approved adapters | Integration owner |
| Support hours and SLA | Defined pilot hours single host limits | Product owner |

### Architecture decision record format

Record context, options considered, chosen decision, reason, consequences, owner, date and revisit trigger. Initial decisions are modular backend, Python/Django business logic, same origin sessions, PostgreSQL shared schema with tenant controls, durable outbox, external private files and single VPS Compose. Revisit only when skill fit, measured performance or customer requirements justify the change.

### Handover acceptance

Provide repository access, build instructions, lockfiles, approved API contract, data dictionary, migration history, environment variable inventory, credential custody, release digests, monitoring access, backup/restore evidence and unresolved issue register. Train owner/reception on one actual operating day. Obtain acceptance for workflow behavior and known limitations without claiming approvals that have not happened.

### Future documents generated from evidence

During development add reviewed architecture decisions, sprint estimates, test execution reports, migration reconciliation, security review findings, provider approval records, actual deployment records, incident reports and signed UAT. Before sale add qualified legal/commercial terms privacy notices and data processing agreements for target countries. They cannot be truthfully completed as signed or validated records before the corresponding work exists.

## Build order for Codex

The initial implementation request covers working R1 followed by R2 operations in dependency order. Complete each slice through frontend, API, database, permission checks and acceptance evidence before moving to the next. Keep R3 provider-dependent features behind explicit adapters and record prerequisites rather than faking successful integrations.

1. Inspect the repository and preserve existing work; establish real app paths and supported lockfiles.
2. Build Docker development services, application health endpoints, CI checks and tenant-scoped authentication.
3. Deliver one complete journey: owner invitation, member registration, purchased plan, invoice, partial collection, receipt and checkin.
4. Complete R1 scheduling, booking credits, cash close, reminders, imports, exports, reports and member portal.
5. Complete R2 staff shifts, leave, commissions/pay exports, expenses, POS/stock, facilities/maintenance and coaching with scoped health access.
6. Exercise the documented acceptance and recovery gates; leave provider-dependent R3 work accurately marked.

Maintain a concise `PROGRESS.md` in the implementation repository with completed requirement IDs, executed checks, pending work and exact next steps. At present only the specification and templates exist; do not prefill implementation tasks as completed.

The `infra/` examples require application source, real lockfiles, correctly scoped database roles, private environment files and image digests. Generate working local development configuration during implementation. Do not claim the provided production examples are runnable before those prerequisites are supplied.

## Reference policy

Framework and infrastructure references are listed in `references/official_sources.txt`. Preserve the stack baseline and recheck supported patches before installing dependencies. The earlier market report is background; its prices and domain results are historical snapshots.
