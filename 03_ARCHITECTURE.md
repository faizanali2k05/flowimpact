# Fitnuvio Architecture and Technology Stack

Version 1.1 | 16 October 2026 | Proposed implementation baseline

Fitnuvio is the selected working brand for this documentation pack. Domain availability does not establish ownership, Instagram availability or trademark clearance. This document is part of the seven-document specification in docs/. Read it with the machine-readable contracts and matrices.

## System architecture

Use a modular Django backend with one transactional PostgreSQL database. This suits a relational operations product with many forms, reports and permission rules. Keep business decisions in backend services instead of duplicating them in Next.js route handlers or n8n. The frontend calls the backend through one origin. Celery handles asynchronous notifications, exports and periodic reconciliation.

### Selected stack

| Layer | Recommendation | Reason |
| --- | --- | --- |
| Web | Next.js 16 latest supported security patch with TypeScript on Node 24 LTS | Dashboard and portal with a well supported Docker path |
| UI | Tailwind CSS shadcn style components React Hook Form and Zod | Reusable forms and accessible primitives with local validation |
| Remote data | TanStack Query with generated API types | Controlled caching pagination retries and invalidation |
| API | Python 3.13 Django 5.2 LTS DRF and drf spectacular | ORM migrations sessions admin and explicit API schemas |
| Database | PostgreSQL 17 latest minor psycopg 3 | Relational integrity transactions indexes and row policies |
| Jobs | Celery stable compatible release and Redis 8 broker | Separate slow work from reception requests |
| Reverse proxy | Caddy 2 stable | TLS termination and routing on the VPS |
| Packaging | Docker Engine with Compose v2 | Repeatable single host service lifecycle |
| Files | Private S3 compatible object storage | Files and offsite backups survive VPS loss |
| Verification | pytest pytest django Playwright and k6 | Domain authorization browser and performance evidence |

Django's official page lists 5.2 as an LTS series supported through April 2028. Next.js lists 16 as Active LTS at the time of research. Select the latest patched supported release when creating lockfiles; recheck before deployment. Python and JavaScript dependency versions must be validated together. Do not pin guessed patch versions from this handbook. [S1 S2 S3 S4]

### Development speed and runtime speed

Django is recommended because this application needs mature data modeling, admin workflows and migrations. Database design, query count, pagination, network distance and background processing will determine much of perceived speed. A TypeScript team that is substantially faster in NestJS may prefer it, but that changes the ORM, permissions implementation, job tooling and this reference design. Do not split into multiple backend languages for the initial release.

### Component boundaries

| Component | Owns | Must not own |
| --- | --- | --- |
| Next.js web | Rendering forms navigation and optimistic presentation | Authoritative invoice totals and access decisions |
| Django API | Authentication permissions business transactions and audit | Long running report generation in request workers |
| PostgreSQL | Durable facts constraints outbox and financial history | Cache expiry as business state |
| Worker | Authorized tenant scoped task execution and retries | Unchecked cross tenant context from a queue message |
| Scheduler | Dispatching due tasks from durable outbox records | Multiple uncoordinated copies of the same schedule |
| Redis broker | Short term task transport | Only copy of a fee payment or reminder instruction |
| Caddy | TLS routing request limits and public access boundary | Application role or membership checks |

### Authentication and caching

Browser sessions are Django database sessions with Secure HttpOnly SameSite Lax cookies and CSRF protection. The UI obtains a CSRF cookie before login and sends X-CSRFToken on unsafe methods. Enforce CSRF on anonymous login explicitly; DRF session behavior alone is insufficient for that endpoint. Keep browser and API on the same origin to avoid a second cross origin auth design. [S5]

Authenticated pages and tenant API responses use private no store caching. Do not place member records in shared Next.js static rendering caches. Tenant aware UI query keys include selected tenant and branch, and switching gyms clears user scoped cached results. Server rendering must explicitly forward only the current user's session or render a client shell; never use a global service identity for member pages. [S3]

### Platform operations

Platform subscription records use a separate operator permission path. Ordinary platform staff cannot open member health records. Emergency support access requires a time bound grant and audit reason. Platform endpoints are deployed behind stronger authentication and a private administrative access path. No public wildcard custom domains are required for R1.

## Performance and reliability

Optimize the workflow first: keep reception queries indexed, return small paginated payloads, move exports and notifications to workers, and prevent financial races with transactions. The stack alone does not establish performance. Measure server processing, browser rendering and network latency separately.

### Proposed starting VPS

| Environment | Starting allocation | Limits |
| --- | --- | --- |
| Development or small pilot | 2 vCPU 4 GB RAM SSD | Build images elsewhere reduce worker concurrency and watch memory |
| Initial production planning | 4 vCPU 8 GB RAM 80 to 160 GB SSD | Single host with offsite files/backups and measured headroom |
| Growth | Separate database then scale app and workers as evidence requires | Capacity depends on actual queries data and jobs |

These are resource estimates, not a guaranteed member/tenant count or provider price quote. Source builds, video hosting, malware scanners, n8n and large observability stacks are not included. Prefer building immutable images in CI rather than consuming production VPS memory during Next.js builds.

### Performance budget

Proposed core API p95 is under 400 ms, member search under one second in the reception browser, and operational dashboard under two seconds after authentication on the agreed network. Test first at 25 concurrent users with a representative dataset, then 50 and 100 only if relevant. Document tenant count, total members, active memberships, invoice history and booking contention. Do not report an empty database benchmark as production capacity.

Use browser bundle analysis, server components where useful, code splitting, compressed assets and appropriate image sizing. Sensitive pages remain dynamic/private. Add cache only for demonstrably expensive safe data and include tenant/permission context in cache keys. Do not evict Celery broker tasks to cache member search results; use a separate Redis cache instance if caching is added. [S3 S12]

### Database and worker budget

Start with two Gunicorn workers and one Celery worker process; tune after measurement. Limit query count and inspect slow queries. Set connection limits and timeouts consciously, and account for web workers, job concurrency, migrations and monitoring. Use connection pooling only when needed and verify transaction local RLS behavior with the pool mode.

Outbox events are committed with business mutations. A dispatcher claims due events safely and enqueues work. Workers mark completion with idempotent business effects. Redis AOF reduces transport loss but is not the only recovery mechanism. On worker or broker restart, unfinished outbox records are redispatched. Keep exactly one periodic scheduler or use a distributed scheduling lock.

### Reliability limits and monitoring

The single VPS is a failure domain. Docker restart policies and persistent volumes recover processes, not a lost server. A second region or replica database requires a separate availability design. Proposed operational alerts are sustained CPU over 80 percent, memory over 85 percent, disk over 75 percent warning or 85 percent critical, repeated 5xx, queue age over five minutes, failed backup and expired TLS. Tune thresholds after observing the pilot.

### Measurement before scaling

When API latency rises, inspect query plans and connection saturation before increasing language/runtime complexity. If jobs delay checkin, isolate job resources. If database IO or backup windows dominate, move PostgreSQL to a dedicated host. Scale frontend/API replicas only with a reviewed Next.js cache/version strategy and shared session/database access. Keep one architecture decision record for each measured scaling change.

## Reference policy

Framework and infrastructure references are listed in `references/official_sources.txt`. Preserve the stack baseline and recheck supported patches before installing dependencies. The earlier market report is background; its prices and domain results are historical snapshots.
