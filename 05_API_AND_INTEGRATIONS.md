# Fitnuvio API and Integration Specification

Version 1.1 | 16 October 2026 | Proposed implementation baseline

Fitnuvio is the selected working brand for this documentation pack. Domain availability does not establish ownership, Instagram availability or trademark clearance. This document is part of the seven-document specification in docs/. Read it with the machine-readable contracts and matrices.

## API contract

contracts/openapi.yaml is the proposed R1 integration contract. It includes authentication, member and plan management, memberships, freezes, invoices, partial payments, refunds, cash close, checkins, scheduling, bookings, leads, imports, reports and exports. It is not an implemented endpoint inventory. Expansion modules use the same conventions but require their own contract changes before development.

### Transport and authentication

Use HTTPS and /api/v1. Login creates a Django session. Obtain CSRF before anonymous login, refresh the CSRF token after successful login, and attach it to unsafe browser requests. Cookies are never stored in localStorage. Use a different reviewed authentication design when native apps or third party clients are actually introduced. Authentication endpoints use no tenant header. Business endpoints require X-Tenant-ID and branch dependent operations include branch_id. The server verifies both.

### Request rules

Use ISO UTC timestamps with offsets, UUID identifiers and integer minor unit amounts. Write commands use Idempotency-Key where specified. The server scopes the key to tenant authenticated actor command and normalized request hash, records it in the same transaction as the mutation, and retains the response for a defined retry window. Same key and payload returns the original response. Same key with a different payload returns 409. A unique provider event key independently protects gateway events.

Use If-Match or version fields on editable resources to prevent lost updates. Maximum list page size is 100, default 25. Supported filters and ordering are allowlisted. Search cannot bypass tenant or branch scoping. No arbitrary model field updates or mass assignment is allowed. The draft contract uses page based pagination; high volume attendance feeds can switch to a separately versioned cursor contract.

### Error contract

Return a JSON object containing code, message, field_errors when relevant, and request_id. Use 400 for invalid input, 403 for CSRF or authorization failures, 404 for inaccessible objects, 409 for capacity or version conflicts, 422 only if explicitly introduced in a future contract, and 429 for throttling. DRF SessionAuthentication can return 403 for unauthenticated requests; the frontend treats the documented authentication_required code as a sign in redirect rather than assuming every anonymous request is 401.

### Transaction examples

POST payments accepts invoice_id, amount_minor, currency, method and optional external reference. It creates one payment and one allocation atomically after validating tenant branch invoice balance and currency. The receipt reflects confirmed recorded money, not a screenshot upload alone. Provider pending state remains distinct from settled. Refund requests refer to a payment, require permission and reason, and append reversal entries after approval.

POST bookings locks the occurrence, verifies membership and session entitlement, checks duplicate active booking, and deducts or reserves one credit in the same transaction. If there is no seat it returns capacity_conflict. Explicit waitlist entry is a different command. Notifications are emitted through the outbox only after the successful transaction.

### Files and webhooks

An authorized upload initialization returns a private signed URL for an allowlisted content type and size. Finalization verifies actual size type and checksum, quarantines unscanned content and associates it with the tenant. Private file reads require authorization before a short lived download URL is issued. Do not serve the entire media directory publicly through Caddy.

Payment and messaging webhooks are provider specific routes. Verify signatures on raw bodies, timestamp/replay rules and provider account ownership before persisting a provider event. Return promptly after durable acceptance and process asynchronously. Failure retries must be safe.

### Version management

Generate client types from the approved OpenAPI file and validate drift in CI. Additive optional fields can remain in v1. Removal, changed money semantics, authentication changes or renamed required fields require a compatibility plan and deprecation window. The product owner and API owner sign off before incompatible client rollout.

## External integrations

Start with manual cash/bank recording and approved email delivery. Introduce payment automation, WhatsApp and hardware only through explicit adapters. Each adapter has a credential owner, tenant mapping, sandbox tests, health check, retry policy, rate budget and removal procedure.

### Payment adapters

Separate gym SaaS subscription collection from member to gym collection. Record merchant country, provider account identifier, supported currencies, recurring capability, webhook secret rotation and settlement reconciliation. A provider supporting international customers does not automatically support onboarding a Pakistani gym merchant. Stripe's published business availability is the reference for eligibility; verify the actual country and account before implementation. [S9]

Use hosted provider payment pages where possible and store tokens/references rather than card details. Verify signed events, deduplicate provider account plus event ID, persist raw event securely with a short retention policy, and process idempotently. For a timeout reconcile by provider reference before initiating another charge. Support pending, failed, confirmed, refunded and disputed states. Do not assume one charge or installment is interchangeable with a recurring mandate.

### WhatsApp and email

Choose official WhatsApp Business Platform integration, record the tenant's authorized sender and approved templates, and separate service and promotional consent. Costs vary with recipient market and message category; do not sell unlimited usage before measuring it. Meta's current pricing documentation is the authority. [S10] Persist message category, template version, consent basis, recipient, due time and delivery status. Send sensitive information only inside authenticated app views.

Email needs authenticated sending domain configuration, bounce and complaint handling, unsubscribe rules for promotional content and a provider event signature check. Invitations and password resets use expiring tokens and neutral responses that do not disclose whether an address exists.

### Attendance hardware

The R1 QR function records app attendance. Physical access requires a validated device model, branch pairing and documented failure mode. A bridge uses per device credentials, monotonic or unique event IDs, a clock drift check, expiring local entitlement cache and signed/replay safe sync. Offline attendance is an R3 feature, not promised by a normal PWA cache. Emergency exit behavior must follow the physical device and facility requirements and must not depend on SaaS billing availability.

### Storage and backups

Use a private S3 compatible bucket with least privilege application credentials, separate backup credentials, encrypted transport, versioning where available and tested restore. A local Docker volume is persistence on the same machine, not an offsite backup. Match the storage location and retention to customer requirements.

### AI and n8n

Begin with approved gym FAQs, pricing and scheduling lookup, lead capture and staff handoff. Do not give AI direct SQL or unrestricted financial tools. Enforce actor tenant and branch permissions on every tool call outside the model. An AI request cannot create a refund or alter membership rules without an existing authorized workflow.

n8n is optional and external to the core billing path. Current n8n guidance distinguishes organization authored client workflows from customer configurable automation products; review the actual usage against its license before offering a workflow editor. Keep health data out of default prompts and provider logs. [S11]

### Deferred adapters

Accounting export, video conferencing, native app push, Apple Health/Fitbit/Garmin and separate app store white label are future integrations. Confirm provider approval, data scope, maintenance cost and user demand before building them. This pack does not claim those provider accounts or permissions already exist.

## Privileged authentication flow

The proposed contract includes password login, an MFA challenge, MFA verification and protected enrollment/confirmation. Owner and platform access requires the second factor. A password-only or enrollment-only session must not receive tenant business permissions. Recovery codes are shown once, stored hashed and audited when used. Keep the implementation consistent with the OpenAPI responses.

## Reference policy

Framework and infrastructure references are listed in `references/official_sources.txt`. Preserve the stack baseline and recheck supported patches before installing dependencies. The earlier market report is background; its prices and domain results are historical snapshots.
