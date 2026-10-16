# Fitnuvio Software Requirements and Business Rules

Version 1.1 | 16 October 2026 | Proposed implementation baseline

Fitnuvio is the selected working brand for this documentation pack. Domain availability does not establish ownership, Instagram availability or trademark clearance. This document is part of the seven-document specification in docs/. Read it with the machine-readable contracts and matrices.

## Requirements and acceptance

The requirements matrix in matrices/requirements.csv is the normative feature register. Each FR identifier has one release, one permission and a concrete acceptance scenario. The corresponding test identifier is AT followed by the same three digits. Feature additions must update requirements, contracts, data design, permissions and tests together.

### System invariants

Every tenant record must carry a tenant key. Every tenant linked foreign key must preserve that key. Every branch operation validates both tenant association and branch scope. Every privileged action is denied unless explicitly granted. Financial totals are represented in integer minor units with an ISO currency. Posted entries are corrected by traceable reversal or adjustment. Booking and stock operations that compete for a limited resource must lock or otherwise serialize the relevant record.

### Required behavior

An implementation must satisfy FR001 through FR027 and FR041 before operational pilot acceptance. FR028 through FR037 complete gym operations. FR038 through FR040 are expansion features whose external approvals and provider integrations can be delivered separately. The detailed test data and outputs are in the acceptance matrix, not implied by screen presence.

### Nonfunctional requirements

| Identifier | Requirement | Verification |
| --- | --- | --- |
| NFR001 | Tenant and branch isolation on API background jobs files and exports | Two tenant and multi branch adversarial tests |
| NFR002 | Target p95 core API response under 400 ms at agreed test load | Repeatable measured load test with dataset and hardware recorded |
| NFR003 | Target responsive reception search under one second excluding device network delay | Browser trace and API timing |
| NFR004 | Financial and reservation retries are idempotent | Duplicate and concurrent request tests |
| NFR005 | Proposed pilot recovery point within 24 hours and recovery time within 4 hours | Encrypted backup and clean restore drill |
| NFR006 | Useful keyboard navigation readable validation and WCAG 2.2 AA design target | Automated checks and manual keyboard screen reader review |
| NFR007 | Audit money permissions and sensitive record access | Event review without secrets or medical notes in logs |
| NFR008 | Maintenance and release deployment are repeatable | Staging deployment and rollback evidence |
| NFR009 | Supported framework patches and immutable release images | Lockfiles image digests and dependency review |
| NFR010 | Export and removal requests follow defined retention rules | Authorized export and deletion workflow test |

These are proposed measurable targets, not achieved benchmarks or guarantees. Availability on a single VPS is a best effort objective with maintenance windows, not high availability. Set a business SLA only after measured operation.

### Errors and failure behavior

Validation errors identify fields without exposing another person's records. Missing or unauthorized object reads use a consistent not found response. CSRF failures and forbidden actions must not be retried blindly. Concurrent edits use a version field and return conflict. Provider timeout leaves payment pending, and staff can reconcile by provider reference. Messaging failure does not roll back a successful fee collection.

### Completion definition

A requirement is complete only when its API and interface are implemented, authorization and audit are applied, its acceptance scenario passes, relevant operations documentation is updated, and the product owner accepts the observed behavior. A draft document is not evidence of implemented functionality.

## Domain rules and state transitions

These defaults remove ambiguous behavior during implementation. They are proposed product policies, to be reviewed with pilot gyms before acceptance. Store a policy version and purchase snapshot so later configuration changes do not rewrite existing agreements.

### Membership rules

Memberships have start inclusive and end exclusive validity timestamps. A local date only end means the member can attend through that local calendar day. Frozen memberships do not grant attendance unless a distinct permitted service exists. Freeze requests need approved start and end dates and cannot overlap. Automatic extension behavior is part of the purchased plan. Cancellation records notice, effective date, eligibility and refund policy independently from access deactivation.

Overdue is a financial state, not a replacement for every membership lifecycle state. Access eligibility combines validity, freeze/cancellation, branch entitlement, grace policy and service restrictions. An owner may allow a time limited grace visit; record the reason and actor. Never change a posted payment to hide an overdue balance.

### Invoices and payments

Draft invoices may be edited. Issued invoices preserve numbering, line snapshots, tax/discount calculation and currency. Paid state derives from confirmed allocations and credits. A payment can be pending, confirmed, failed or reversed. Cash recorded by authorized reception becomes confirmed with an actor and cash session. A bank screenshot alone is pending until verified. Provider settlement and customer payment confirmation are related but distinct statuses.

Amounts are minor unit integers. Use a defined per line tax rounding policy and invoice total as sum of rounded line totals. Example with no tax: an invoice of 500000 PKR minor units receives 300000; outstanding is 200000. A second repeated command with the same idempotency key does not allocate another 300000. Overpayment becomes an explicitly recorded unapplied credit, not a negative invoice balance hidden in UI.

Refund requests require a reason and authorized approval. Sum of completed refunds cannot exceed confirmed refundable money. Reversals restore invoice due or consume an approved credit note according to the chosen accounting policy. Never delete the original receipt. A refund after PT commission approval creates an adjustment in the next reviewed pay run.

### Cash closing

Each drawer has one open session per branch/drawer. Expected cash is opening float plus confirmed cash receipts minus approved cash refunds and paid out amounts. Card and bank collections are shown separately. Counted cash and variance are recorded with signoff. Reopening a closed session requires manager permission and a new audit event. The original close remains visible.

### Bookings and session credits

An occurrence belongs to one branch and resource schedule. Instructor and room overlaps require explicit resolution. Capacity is locked while confirming a booking. Cancellation rules use the member's purchased policy and local occurrence time. A cancellation can refund a credit, consume a credit or create a no show charge, but only once. A waitlist offer reserves a place for a defined interval, proposed ten minutes, and then expires. Disable the offer feature until those state transitions are implemented.

### Staff and operations

A session earns commission only under the configured evidence rule, proposed completed attendance plus confirmed related payment. Commission percentages are snapshot values. Approved pay runs lock their items and export totals. Statutory payroll filing is outside scope. Stock movements preserve quantity sign, reason and reference. Selling an expired batch or insufficient available stock is denied unless policy explicitly permits an authorized adjustment. An out of service asset blocks only the services/resources actually linked to it.

### Platform billing and failure rules

Proposed platform lifecycle is trial, active, grace, restricted and suspended. Default grace is seven calendar days; this is an owner decision, not a legal rule. Restricted mode permits owner subscription renewal and a verified export request. Operational treatment of existing bookings and reception must be agreed before enforcing lockout. Data removal follows retention and notice policy, never immediate subscription expiry.

### Notification rules

Recheck invoice/membership state immediately before sending. Stop reminders after reconciliation, cancellation or opt out for the relevant category. Keep attempt and provider delivery states separate. Failed reminders create an actionable queue entry; they never undo the original payment. Duplicate delivery callbacks update the existing message only.

## Functional requirement register

The following register is included here so the Markdown specification is self-contained. matrices/requirements.csv contains the same IDs and matrices/acceptance_tests.csv contains their execution scenarios. No case has been executed against an implemented application yet.

### FR001 Tenant onboarding

**Release:** R1  
**Permission:** `tenant.create`  
**Acceptance case:** `AT001`

Create a tenant and branch with timezone, currency and owner invitation.

**Acceptance:** New gym is isolated and owner completes an expiring one use invitation.

### FR002 Identity and sign in

**Release:** R1  
**Permission:** `identity.manage`  
**Acceptance case:** `AT002`

Use secure sessions, reset flow and revocable access.

**Acceptance:** An expired reset token fails and sign out invalidates the server session.

### FR003 Tenant selection

**Release:** R1  
**Permission:** `tenant.enter`  
**Acceptance case:** `AT003`

Validate active association before any tenant business query.

**Acceptance:** A user associated only with gym A cannot select gym B or fetch its records.

### FR004 Branch authorization

**Release:** R1  
**Permission:** `branch.access`  
**Acceptance case:** `AT004`

Apply branch restrictions to reads, writes, reports and exports.

**Acceptance:** A branch A receptionist cannot export branch B members through guessed IDs.

### FR005 Member registration

**Release:** R1  
**Permission:** `member.create`  
**Acceptance case:** `AT005`

Create a unique membership number and normalized contact record.

**Acceptance:** Duplicate normalized phone warns for review and does not merge two people automatically.

### FR006 Plan versions

**Release:** R1  
**Permission:** `plan.manage`  
**Acceptance case:** `AT006`

Preserve a purchased plan snapshot with price and cancellation rules.

**Acceptance:** A later plan price edit leaves an existing contract and invoice unchanged.

### FR007 Membership state

**Release:** R1  
**Permission:** `membership.manage`  
**Acceptance case:** `AT007`

Manage scheduled, trial, active, frozen, cancelled and expired states.

**Acceptance:** A backdated cancellation uses the agreed policy and retains the history.

### FR008 Freeze

**Release:** R1  
**Permission:** `membership.freeze`  
**Acceptance case:** `AT008`

Store approved freeze dates and versioned extension calculation.

**Acceptance:** A freeze cannot overlap an approved freeze or silently extend an annual plan twice.

### FR009 Invoices

**Release:** R1  
**Permission:** `invoice.issue`  
**Acceptance case:** `AT009`

Issue itemized invoices with minor unit amounts and currency.

**Acceptance:** Two items with discount and tax reproduce the displayed total without floating point error.

### FR010 Partial collections

**Release:** R1  
**Permission:** `payment.record`  
**Acceptance case:** `AT010`

Allocate a payment to invoices atomically.

**Acceptance:** PKR 3000 against PKR 5000 leaves PKR 2000 due and produces a receipt.

### FR011 Idempotency

**Release:** R1  
**Permission:** `payment.record`  
**Acceptance case:** `AT011`

Deduplicate repeated money, booking and check in commands.

**Acceptance:** The same payment key with the same payload returns the original receipt; a changed payload conflicts.

### FR012 Refund approvals

**Release:** R1  
**Permission:** `refund.approve`  
**Acceptance case:** `AT012`

Record approval and append reversing financial entries.

**Acceptance:** A second full refund cannot exceed the original refundable balance.

### FR013 Cash close

**Release:** R1  
**Permission:** `cash.close`  
**Acceptance case:** `AT013`

Compare expected and counted cash by drawer and business day.

**Acceptance:** Cash card and bank payments appear in separate totals and a variance needs a reason.

### FR014 Attendance

**Release:** R1  
**Permission:** `attendance.checkin`  
**Acceptance case:** `AT014`

Evaluate membership and branch eligibility with an override trail.

**Acceptance:** Expired membership is denied unless an authorized manager supplies an override reason.

### FR015 QR credentials

**Release:** R1  
**Permission:** `attendance.checkin`  
**Acceptance case:** `AT015`

Use short lived member credentials and replay controls.

**Acceptance:** A captured expired QR is rejected and repeated event IDs do not duplicate attendance.

### FR016 Scheduling

**Release:** R1  
**Permission:** `schedule.manage`  
**Acceptance case:** `AT016`

Create class and PT occurrences with staff and resource checks.

**Acceptance:** An instructor cannot be assigned to overlapping occurrences without an authorized exception.

### FR017 Booking

**Release:** R1  
**Permission:** `booking.create`  
**Acceptance case:** `AT017`

Reserve capacity and consume credits transactionally.

**Acceptance:** Two requests for the last seat result in one confirmed booking and no double deduction.

### FR018 Cancellation and waitlist

**Release:** R1  
**Permission:** `booking.cancel`  
**Acceptance case:** `AT018`

Apply a versioned cancellation policy and offer seats in order.

**Acceptance:** Late cancellation follows the purchased policy and a seat offer expires before the next offer.

### FR019 Staff basics

**Release:** R1  
**Permission:** `staff.manage`  
**Acceptance case:** `AT019`

Maintain staff profiles and time bound role grants.

**Acceptance:** Removing a trainer grant revokes client access on the next authorized request.

### FR020 Lead follow up

**Release:** R1  
**Permission:** `lead.manage`  
**Acceptance case:** `AT020`

Assign inquiries trials and follow up dates to staff.

**Acceptance:** A lead conversion links to one member and preserves the source and activity history.

### FR021 Reminders

**Release:** R1  
**Permission:** `notification.send`  
**Acceptance case:** `AT021`

Queue policy based reminders with consent and stop rules.

**Acceptance:** A reconciled renewal prevents a not yet sent overdue reminder from being delivered.

### FR022 Member portal

**Release:** R1  
**Permission:** `member.self`  
**Acceptance case:** `AT022`

Show the member only their own balances bookings and profile.

**Acceptance:** Changing the member ID cannot reveal another member or family payer details.

### FR023 Operational reporting

**Release:** R1  
**Permission:** `report.view`  
**Acceptance case:** `AT023`

Report collections dues renewal eligibility and attendance.

**Acceptance:** Cash close agrees with the payment ledger for the same branch date and currency.

### FR024 CSV migration

**Release:** R1  
**Permission:** `import.run`  
**Acceptance case:** `AT024`

Preview validate import and reconcile source counts and balances.

**Acceptance:** A row with an invalid expiry is rejected with row number and can be retried without duplication.

### FR025 Audit

**Release:** R1  
**Permission:** `audit.view`  
**Acceptance case:** `AT025`

Record actor tenant branch action reason and correlation ID.

**Acceptance:** A refund approval and permission change remain attributable after the actor is disabled.

### FR026 Platform subscriptions

**Release:** R1  
**Permission:** `platform.subscription`  
**Acceptance case:** `AT026`

Track trial active grace restricted and suspended entitlements.

**Acceptance:** An expired trial follows grace policy while the owner can request export and renewal.

### FR027 Export and privacy requests

**Release:** R1  
**Permission:** `export.run`  
**Acceptance case:** `AT027`

Authorize track and expire downloadable exports.

**Acceptance:** An export token is scoped expires and cannot be opened by another tenant.

### FR028 Shifts and leave

**Release:** R2  
**Permission:** `shift.manage`  
**Acceptance case:** `AT028`

Manage shifts attendance corrections and approved leave.

**Acceptance:** Approved leave flags a conflicting shift and records who resolved it.

### FR029 PT commissions

**Release:** R2  
**Permission:** `commission.approve`  
**Acceptance case:** `AT029`

Calculate commissions from approved session and payment evidence.

**Acceptance:** A later refunded session creates a commission adjustment rather than rewriting approved pay.

### FR030 Payroll export

**Release:** R2  
**Permission:** `payroll.export`  
**Acceptance case:** `AT030`

Export reviewed earnings deductions and payout references.

**Acceptance:** Only an approved locked pay run can be exported and its totals match the review.

### FR031 Expenses

**Release:** R2  
**Permission:** `expense.approve`  
**Acceptance case:** `AT031`

Capture category supplier tax evidence and branch approval.

**Acceptance:** An unapproved expense is excluded from approved operating expense reports.

### FR032 POS

**Release:** R2  
**Permission:** `pos.sell`  
**Acceptance case:** `AT032`

Sell goods with tax discount receipt and stock movement.

**Acceptance:** Two simultaneous sales cannot sell the same last unit when negative stock is disabled.

### FR033 Procurement and stock

**Release:** R2  
**Permission:** `inventory.manage`  
**Acceptance case:** `AT033`

Track purchase receipts batches adjustments and returns.

**Acceptance:** An expired supplement batch cannot be sold and a return restores the correct batch only.

### FR034 Equipment

**Release:** R2  
**Permission:** `maintenance.manage`  
**Acceptance case:** `AT034`

Register assets maintenance schedules and repair tickets.

**Acceptance:** An out of service resource is unavailable for new bookings and manager sees affected occurrences.

### FR035 Coaching

**Release:** R2  
**Permission:** `coaching.manage`  
**Acceptance case:** `AT035`

Assign trainers and deliver versioned programs.

**Acceptance:** An unassigned trainer cannot read a client program even with its exact identifier.

### FR036 Health and progress

**Release:** R2  
**Permission:** `health.view`  
**Acceptance case:** `AT036`

Collect minimum optional health information with separate permissions.

**Acceptance:** A receptionist cannot retrieve injury notes or private progress photos.

### FR037 Complaints and support

**Release:** R2  
**Permission:** `support.manage`  
**Acceptance case:** `AT037`

Assign tickets and track resolution communication.

**Acceptance:** An unresolved complaint cannot be marked closed without a resolution note.

### FR038 Gateway integration

**Release:** R3  
**Permission:** `gateway.manage`  
**Acceptance case:** `AT038`

Verify signed provider events and reconcile settlement.

**Acceptance:** Duplicate provider event IDs create one allocation and a pending transfer is not shown as settled.

### FR039 Hardware bridge

**Release:** R3  
**Permission:** `device.manage`  
**Acceptance case:** `AT039`

Allow paired branch devices to sync replay safe events.

**Acceptance:** An offline device uses expiring cached entitlements and its duplicate sync creates one event.

### FR040 AI assistance

**Release:** R3  
**Permission:** `ai.use`  
**Acceptance case:** `AT040`

Answer approved gym FAQs and hand off uncertain queries.

**Acceptance:** A request to change price issue a refund or advise medication cannot execute a privileged action.

### FR041 Privileged MFA

**Release:** R1  
**Permission:** `identity.manage`  
**Acceptance case:** `AT041`

Require a second factor for platform and gym owner access with reviewed enrollment and recovery.

**Acceptance:** A password-only owner login cannot read gym records until its second factor is verified.

## Reference policy

Framework and infrastructure references are listed in `references/official_sources.txt`. Preserve the stack baseline and recheck supported patches before installing dependencies. The earlier market report is background; its prices and domain results are historical snapshots.
