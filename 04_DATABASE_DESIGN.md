# Fitnuvio Database Design

Version 1.1 | 16 October 2026 | Proposed implementation baseline

Fitnuvio is the selected working brand for this documentation pack. Domain availability does not establish ownership, Instagram availability or trademark clearance. This document is part of the seven-document specification in docs/. Read it with the machine-readable contracts and matrices.

## Schema and isolation

The PostgreSQL draft in database/schema.sql covers the domain entities and tenant boundaries. Django migrations will become the executable schema once development begins. Do not apply both the sample DDL and ORM generated table creation to one database. The draft deliberately excludes Django framework tables such as sessions permissions migrations and admin logs.

### Core entity groups

| Domain | Main entities | Integrity rule |
| --- | --- | --- |
| Platform | tenant platform_subscription account | Platform billing remains separate from member collections |
| Access | branch tenant_user role_grant invitation | Grants are time bounded and branch scoped |
| Members | member plan membership membership_event consent | Plan and policy snapshots survive later edits |
| Finance | invoice invoice_line payment allocation refund cash_session cash_count | Currency matches allocations and refundable balance cannot be exceeded |
| Attendance | checkin device resource | Replay IDs are unique per source |
| Scheduling | occurrence booking credit_entry | Capacity and credits change atomically |
| Staff | staff_profile shift leave_request commission pay_run pay_item | Approved pay is corrected by adjustment |
| Operations | expense product stock_movement supplier purchase_order asset maintenance_ticket support_ticket | Posted movements are append only |
| Coaching | trainer_assignment workout_program progress_entry health_record file_asset | Only purpose authorized staff can retrieve private data |
| Automation | lead notification outbox_event provider_event audit_event idempotency_record import_job | Retry state is durable and scoped |

### Tenant isolation

Use UUID identifiers, tenant_id on each gym domain table, and UNIQUE tenant_id and id to support composite foreign keys. A child references both tenant_id and the parent id, so a mistaken cross tenant relationship fails at the database boundary. Branch identifiers also use a composite reference. Runtime code must validate user membership and branch permissions in addition to database row isolation.

The sample row policy compares tenant_id with a transaction local app.tenant_id value. Missing context matches nothing. The web service starts a transaction, sets candidate tenant context, verifies the authenticated account's active association, and only then runs business operations. Workers follow the same sequence from authorized outbox records. Do not rely on a connection wide SET that could leak through connection reuse. [S6]

Runtime database users must not own tables and must not be superusers or have BYPASSRLS. The draft enables and forces row policies on tenant tables. Schema migrations use a separate owner credential unavailable to the API. Global identity and platform tables need explicit service authorization because they are not tenant row filtered. RLS does not replace field permissions, branch rules or prevention of arbitrary SQL execution. [S6]

### Money and time

Amounts are integer minor units, not floats; PKR 5000 is 500000 minor units. Store ISO currency on financial records and use currency precision metadata. Invoice lines preserve quantity unit amount discount tax and total. Cross row totals, allocation limits, currency matching and refund limits require a transaction service and tests; the DDL does not pretend that simple checks can enforce all of them.

Store instants as timestamptz in UTC, branch business dates separately, and IANA timezone identifiers for display and local scheduling. A membership validity interval is start inclusive and end exclusive. Date only expiry entered by staff is converted to the next local midnight and then UTC. A branch cash day can differ from a UTC date. Do not recompute historical totals using new tax or timezone settings.

### Indexes and query design

Prefix tenant lookup indexes with tenant_id. Index membership status and end time, invoice due date and status, member search fields, occurrence start, checkin time, outbox status and due time. Enforce one active booking per member and occurrence with a partial unique index. Paginate list endpoints and prefetch relations intentionally. Use EXPLAIN ANALYZE with realistic data before adding speculative indexes.

### Lifecycle and retention

Use explicit disabled or archived states for accounts and memberships. Do not soft delete every table indiscriminately. Financial documents retain immutable audit references while unnecessary personal fields can be pseudonymized under an approved policy. Optional progress photos and health notes have separately configurable retention. Owner export and deletion requests require verification, dependencies review and an audit record. Legal retention values remain a country specific decision, not a universal period invented in this pack.

### Migration procedure

Review generated migrations, test forward application on a restored staging database, and record expected lock time. Apply additive schema first, deploy compatible code, backfill in batches, and remove obsolete columns in a later release. Data migrations also respect forced row policies and iterate authorized tenant contexts. Restore is the last resort for a destructive database failure and can lose post backup data. An old application image is safe only while the current schema remains compatible.

## Reference policy

Framework and infrastructure references are listed in `references/official_sources.txt`. Preserve the stack baseline and recheck supported patches before installing dependencies. The earlier market report is background; its prices and domain results are historical snapshots.
