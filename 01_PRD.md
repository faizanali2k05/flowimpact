# Fitnuvio Product Requirements

Version 1.1 | 16 October 2026 | Proposed implementation baseline

Fitnuvio is the selected working brand for this documentation pack. Domain availability does not establish ownership, Instagram availability or trademark clearance. This document is part of the seven-document specification in docs/. Read it with the machine-readable contracts and matrices.

## Product scope

Build a multi tenant application in which each gym operates its members, collections, staff and facilities while the platform owner manages gym subscriptions. Daily reception must remain easy to use. The product should reduce missed renewals and unexplained cash differences and make follow up responsibilities visible.

### Users and responsibilities

The platform operator provisions gyms and manages platform billing. The gym owner controls business policy and branch access. Managers run branch operations. Reception registers members, records fees and checks attendance. Trainers work with assigned clients. Accountants reconcile money and approved staff payouts. Maintenance staff see equipment tickets. Members manage their own membership, bookings and optional progress information.

One person can hold memberships or employment in several gyms. A login is global identity; gym association and permissions are separate. Branch membership does not automatically grant access to all branches.

### Release scope

| Release | Included | Completion evidence |
| --- | --- | --- |
| R1 Operational pilot | Tenant onboarding, roles, branches, import, memberships, fee ledger, receipts, QR reception, classes and PT, basic staff assignments, reminders, owner dashboard and member portal | Pilot completes a full operating week and reconciles each cash day |
| R2 Complete operations | Shifts, leave, commissions, payroll export, expenses, POS, inventory, suppliers, equipment, maintenance, CRM tickets and coaching | Representative workflows and refund effects pass acceptance |
| R3 International expansion | One additional country, approved payments, localization, branch controls, selected AI and validated hardware | Country integration and support readiness evidenced |
| R4 Optional extensions | Native apps, separate white label apps, wearables, franchise policies and advanced integrations | Demand, support cost and integration terms justify each extension |

The first interface is responsive web with optional installable PWA behavior. Offline sensitive records, autonomous clinical advice, statutory payroll filing, a public marketplace and Kubernetes are outside the initial scope. These exclusions protect a coherent first launch and do not remove them from future review.

### Primary journeys

An inquiry becomes a trial, accepts a versioned plan and waiver, makes a verified or recorded payment and receives an invitation. A returning member can be found by phone or membership number and checked in after eligibility is evaluated. Reception collects a fee against an invoice and issues a receipt. A manager closes the cash drawer and records differences. A member books the final class seat without overbooking. An owner reviews overdue balances and assigns follow up. A trainer sees only assigned clients and authorized coaching data.

### Success measures

Collect a baseline before the pilot. Track import accuracy, time to first operational use, staff usage, overdue balance recovery, eligible renewal conversion, cash variance and customer retention. Count money collected only after allocation and settlement rules are met. Track support minutes and direct hosting/message cost per gym. Targets below are proposed acceptance decisions, not industry benchmarks.

Pilot entry requires three participating gyms, representative sample records and named operators. Pilot continuation requires at least three conversions to normal price subscriptions, no unexplained cash balance, regular staff use and no unresolved tenant isolation defect. Do not promise revenue uplift without a before and after comparison that accounts for other changes.

### Commercial principles

Keep platform subscription billing separate from each gym's member payments. Publish branch and member allowances, message limits, hardware costs and migration scope. Provide a communicated grace period on subscription expiry and an owner recovery/export route. The application must distinguish an operational restriction from deletion of customer data.

### Assumptions

The initial country is Pakistan, the default currency is PKR, the default gym timezone is Asia/Karachi and the working language is English with Urdu localization planned. Each tenant may configure country, currency and timezone at onboarding. Currency cannot change after financial activity without a controlled migration. These defaults must be confirmed by the product owner before launch.

## User experience and workspace design

Design role workspaces around the next action. The owner sees collections, dues, renewals, operational exceptions and branch comparison. Reception sees member search, checkin, collect fee and cash drawer. Trainers see assigned clients and upcoming sessions. Members see their own membership balance bookings and trainer programs. Use progressive navigation so a receptionist does not need to scan enterprise settings.

### Screen inventory

| Workspace | Screens |
| --- | --- |
| Shared | Sign in invitation password reset gym switcher branch switcher profile and notification preferences |
| Owner and manager | Overview members leads plans memberships invoices payments refunds cash close staff schedules reports settings and audit |
| Reception | Fast member search checkin fee collection registration receipt and daily close |
| Trainer | Session roster assigned members program builder progress review and commission history |
| Member | Home membership invoices receipts class schedule bookings QR profile preferences and support |
| Expansion operations | Shifts leave pay runs POS stock expenses suppliers assets and maintenance |
| Platform | Gyms subscriptions entitlement overrides service status and audited support grants |

### Form and navigation rules

Persist selected tenant and branch only as a preference; revalidate them on every protected request. Show the active gym and branch prominently. Include empty loading error denied and successful states. Preserve form input after validation failure. Phone numbers use country aware normalization and display. Never auto merge people solely because a family shares a contact number.

Money forms show currency, received amount, allocation and remaining balance before submission. A payment button becomes pending while awaiting the idempotent response. A browser retry cannot create a second receipt. A refund shows the original receipt, available balance, reason and approval requirement. Destructive member actions show business consequences in plain language.

Checkin should use keyboard friendly search and readable status with text plus color. A deny result explains only the necessary operational cause such as expired membership, without exposing health details. A manager override requires a reason and audit. QR attendance recording does not claim to physically open a door until a device integration is validated.

### Permission model

Use explicit resource actions and scopes rather than a single is_staff flag. matrices/permissions.csv defines the baseline. Tenant owner grants are tenant scoped, manager/reception grants are branch scoped, trainer access is assigned client scoped, and member access is self scoped. Health access adds explicit consent and purpose even when the role otherwise permits it. Django admin staff status grants no tenant bypass.

The platform operator has platform management privileges but no automatic member record privilege. Accountants can reconcile finances without coaching notes. Maintenance sees equipment tasks without billing or medical records. Permission changes revoke affected active authorization on the next request; do not rely on a long lived frontend role cache.

### Accessibility and localization

Target WCAG 2.2 AA. Provide programmatic labels, visible focus, keyboard navigation, meaningful validation summaries, sufficient contrast and comfortable touch targets. Test screen reader reading order for tables and dialogs. Use translation keys, locale aware number/date formatting and RTL capable layouts before Arabic rollout. Localize display without changing stored UTC timestamps or minor unit calculations.

### Notifications and consent

Separate essential service notices from promotional consent. Member preferences show channels and categories. A successful database action can display receipt while message delivery remains queued. Private health or progress details must not appear in push notification previews or unsolicited WhatsApp content.

## Brand direction

Product name: **Fitnuvio**. Suggested pronunciation: fit-new-vee-oh. Descriptor: **Gym Management Platform**. Suggested tagline: **Your entire gym, connected.** This is an invented brand direction, not a dictionary meaning or cleared trademark.

Use a calm, readable operations interface with a visible gym and branch switcher, clear financial amounts, searchable data tables, responsive forms and accessible feedback. Prioritize reception speed and member self service. Product screens must use real API data; synthetic records belong only in clearly labeled development fixtures.

## Reference policy

Framework and infrastructure references are listed in `references/official_sources.txt`. Preserve the stack baseline and recheck supported patches before installing dependencies. The earlier market report is background; its prices and domain results are historical snapshots.
