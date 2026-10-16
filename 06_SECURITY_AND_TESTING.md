# Fitnuvio Security and Quality Assurance

Version 1.1 | 16 October 2026 | Proposed implementation baseline

Fitnuvio is the selected working brand for this documentation pack. Domain availability does not establish ownership, Instagram availability or trademark clearance. This document is part of the seven-document specification in docs/. Read it with the machine-readable contracts and matrices.

## Security and privacy

Authorization is a release requirement for every feature. The major risks are cross tenant record access, branch scope bypass, cash or refund manipulation, stolen sessions, exposed exports, malicious uploads and secrets leaked through logs or containers. Each control needs a test and a responsible engineer.

### Identity and access controls

Use framework password hashing, password reset tokens and expiring invitations. Require MFA for platform and gym owner administration before production, and support session revocation. Login, password reset, invitation attempts, QR exchange and exports need server enforced rate limits. Backend permissions must cover list detail action report background job and file routes. Hiding a button is not authorization.

Use Secure HttpOnly cookies with SameSite Lax, session rotation at login and CSRF on unsafe methods. Verify Origin/Referer according to Django configuration. Caddy is the only public reverse proxy, and the API must trust forwarded HTTPS headers only because clients cannot reach its port directly. DEBUG is false, hosts are explicit, secrets differ by environment, and Django check deploy is run against production settings. [S7]

### Sensitive data

Treat health notes and progress photos as separately restricted information. Collect only fields required for coaching and let members decline unnecessary collection. Assigned trainer access is time bound and logged. Staff medical leave evidence is separate from member health. Use encryption in transit, encrypted storage/backups and application level encryption for especially sensitive fields when justified. Key custody is separate from backups.

Country privacy and retention obligations require review before market entry. Draft privacy notices, controller/processor agreements, consent text, subscription terms and vendor contracts are legal review deliverables, not automatically validated by using Django or Docker. The product must already support export, access logging, consent withdrawal and controlled deletion.

### Data boundaries

RLS requires a nonowner runtime database role and tenant context bound to a transaction. Do not give SQL consoles or migration credentials to the web application. All query building uses parameterized ORM or parameterized SQL. Cross tenant foreign keys are blocked in the schema draft. Global account and platform tables require narrow services with explicit filtering. Database isolation alone does not authorize branch or field access. [S6]

### File and automation controls

Use private object storage keys with random identifiers, size/type allowlists, quarantine and malware inspection before sharing. Do not trust browser supplied MIME types. Prevent archive traversal and formula injection in exported CSVs. Signed file URLs have short TTL and authorized issuance. n8n and AI receive only the minimum data needed. Incoming external content is untrusted and cannot grant permissions or change system instructions.

### Container and host controls

Expose only Caddy ports 80 and 443; restrict SSH to administrative sources. Database, Redis, API and worker have no host published ports. Use nonroot application users, read only root filesystems where possible, reduced capabilities and bounded resources. Never mount the Docker socket in app containers. Docker's published port behavior must be checked with the host firewall rather than assuming UFW alone blocks every container port. [S8]

### Audit events

Record tenant, branch, actor, action, object reference, time, reason, request_id and a redacted change summary. Audit permission changes, financial corrections, cash adjustments, exports, sensitive access and support grants. Never log passwords, cookies, gateway secrets, full card data, raw medical notes or private image URLs. Make financial audit append only to ordinary runtime code.

### Security acceptance

Test two tenants, two branches, assigned/unassigned trainers, disabled users, expired grants, CSRF failures and leaked identifiers. Test direct private file links and export download tokens. Scan dependencies and images and resolve exploitable critical/high findings before launch. Record exceptions with owner and expiry rather than silently ignoring them. Restore and incident response exercises complete the security release evidence.

## Testing and release evidence

Use the acceptance scenarios in matrices/acceptance_tests.csv as the behavior baseline. They reference every FR requirement and include expected outcomes, permissions and release. Automated coverage complements a real gym user acceptance test; it does not replace reconciliation with representative records.

### Test layers

| Layer | Coverage | Suggested tool |
| --- | --- | --- |
| Domain | Money rounding validity transitions freeze and cancellation rules | pytest |
| Database | Composite tenant keys constraints RLS and transaction behavior | pytest django with PostgreSQL |
| API | Schema auth CSRF permissions validation and idempotency | DRF APIClient and schema validator |
| Concurrency | Last seat double payment over refund and last stock unit | Real PostgreSQL concurrent sessions |
| Frontend | Registration payment checkin booking and cash close | Playwright |
| Performance | Search reports concurrency and background queue delay | k6 and server metrics |
| Operations | Image deployment rollback backup restore and secret rotation | Staging runbook exercises |

Never validate row policies only as a superuser or table owner. Tests must connect as the same nonowner role used by the API. SQLite is not sufficient for PostgreSQL row policies, locking and concurrent booking tests. [S6]

### Required fixtures

Create two unrelated gyms, two branches in gym A, a person belonging to both gyms, staff with branch limited grants, a trainer with and without assignment, a private health note, active/frozen/expired memberships, issued/part paid/overdue invoices, an almost full class, a refundable payment and a disabled user. Use synthetic records and private test files, not production medical data.

### Release gates

All R1 acceptance cases pass with recorded evidence. Tenant/branch and private file isolation tests pass. No unexplained finance variance remains. API contract and generated client types agree. Dependencies/images have no unresolved exploitable critical/high issue. Deployment health, backup freshness and clean restore are demonstrated. A pilot owner accepts the actual workflows and release notes. Accessibility keyboard review covers reception and payment screens.

### Operational acceptance scenarios

Stop the worker after a payment commits: the receipt remains valid and the outbox later sends one notification. Stop Redis: the system records due events durably and recovers without duplicate payment effects. Reboot the VPS: services recover from volumes. Restore a backup to an isolated clean environment and reconcile counts, balances and sample file checksums. Roll back a compatible application image without reversing migrations blindly.

### Bug management

P0 means tenant data exposure, unavailable critical operation or financial corruption. P1 means a core workflow has no acceptable workaround. P2 means a noncritical workflow is impaired. Every bug records affected version, tenant safe reproduction, expected/actual behavior, severity, owner and regression case. Reopen a requirement if its acceptance behavior fails after release.

### Validation performed for this documentation pack

Static validation checks OpenAPI references and unique operation identifiers, YAML structure, script syntax, CSV consistency, manifest hashes and document layout. These checks do not establish runtime application, database, Docker or VPS correctness. The eventual implementation must execute the tests above before production use.

## Reference policy

Framework and infrastructure references are listed in `references/official_sources.txt`. Preserve the stack baseline and recheck supported patches before installing dependencies. The earlier market report is background; its prices and domain results are historical snapshots.
