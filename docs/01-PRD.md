# GymPro — Product Requirements Document (PRD)

**Version:** 1.0
**Owner:** Solo founder/dev
**Status:** Living document
**Last updated:** 2026-06-27

> This PRD supersedes the scattered "what to build" notes in the original `gympro-*` files.
> It answers **what** we are building and **why**. The **how** lives in `02-TRD.md`.

---

## 1. The one-sentence product

GymPro is a multi-tenant SaaS that lets a gym run its entire operation — members, trainers, billing, health records, progress tracking, and member chat — from one mobile app, where **gym owners are the paying customers**.

## 2. Who pays vs who uses

This distinction drives every prioritization decision. Confusing the two is the most common way gym software dies.

| | Role | They care about |
| --- | --- | --- |
| **Buyer (pays you)** | Gym owner / admin | Does this make me money, save me staff time, and stop members churning? Is it reliable? |
| Operator | Manager | Can I add members and chase unpaid fees in under a minute? |
| Operator | Trainer | Can I see my assigned members, send plans, and track their progress without friction? |
| End user | Member | Is the app fast, does my trainer respond, can I see my progress? |

**Implication:** Features that make the *gym owner* money (billing automation, churn reduction, "members who haven't shown up in 14 days") are higher priority than features that merely delight members. A delighted member who doesn't pay does not save your business.

## 3. The problem (and why now)

Most small/independent gyms run on a chaotic mix of WhatsApp, paper registers, and spreadsheet fee tracking. They lose money to:

- **Forgotten/unpaid fees** — no automated reminders, no single source of truth.
- **Member churn** — no early-warning signal for at-risk members.
- **Trainer–member friction** — plans and progress live in scattered chats and screenshots.
- **No visibility** — the owner can't answer "how many active members? how much revenue this month? who's overdue?" in 10 seconds.

Existing gym software is either enterprise-priced, desktop-first, or built for Western big-box gyms — not the independent gym that needs something simple, mobile, and affordable.

## 4. Business model

Gym owners pay a **monthly per-gym subscription**. Tiering gates features (modules), not seats — independent gyms have few staff but care about capability.

| Plan | Target | Included modules | Indicative price* |
| --- | --- | --- | --- |
| **Starter** | Solo/small gym | Member management, billing + fee reminders, basic trainer assignment | low |
| **Pro** | Growing gym | Starter + chat, health records, progress tracking, exercise plans | medium |
| **Elite** | Established gym | Pro + in-app AI coach, social-media lead AI, advanced reports | high |

\*Set actual pricing against your market (you're selling regionally first). Anchor on "less than the revenue from one recovered unpaid membership per month."

**Critical gap in your existing docs:** none of them describe how the gym owner actually *pays you*. That is a P0 for a paid SaaS and is specified in the TRD (Stripe + subscription state + module gating). You do not have a business until billing-the-gym works.

## 5. Roles & permission scope (product view)

Enforced technically via RLS — see TRD §4. Product-level intent:

- **`platform_owner`** (you) — sees all gyms, manages subscriptions, can impersonate for support.
- **`gym_admin`** — full control of **one** gym.
- **`manager`** — members, billing, assignments, records for their gym.
- **`trainer`** — only their **assigned** members; plans, progress, chat.
- **`member`** — only their **own** data.

Hard rule: a user from Gym A must never see any row from Gym B, even if they reverse-engineer the API. This is a product promise (you're selling to competitors who share your database), not just a tech detail.

## 6. Feature set by priority

Priority labels: **P0 = MVP / cannot ship without**, **P1 = fast-follow**, **P2 = later / Elite-tier**.

### 6.1 Platform / SaaS layer
| Feature | Priority | Notes |
| --- | --- | --- |
| Gym onboarding (create gym, owner account) | P0 | Self-serve or you-onboard-them at first |
| Subscription billing of the gym (Stripe) | P0 | No revenue without this |
| Module/feature gating per gym | P0 | Drives the plan tiers |
| Subscription state enforcement (active/past_due/canceled) | P0 | Suspend access when they stop paying |
| Platform admin console | P1 | Can start as SQL/Studio access; build UI later |

### 6.2 Member management
| Feature | Priority |
| --- | --- |
| Manager creates member → member gets login | P0 |
| Member profile (name, phone, photo, DOB, etc.) | P0 |
| Membership lifecycle (active/inactive, join date, type) | P0 |
| Member directory + search/filter | P0 |
| At-risk / inactive-member flag (e.g. no progress log in N days) | P1 |

### 6.3 Billing (member fees — distinct from §6.1)
| Feature | Priority |
| --- | --- |
| Record fee paid/unpaid, amount, method, due date | P0 |
| Overdue view for manager/owner | P0 |
| Automated fee reminders (push/WhatsApp via n8n) | P1 |
| Revenue summary for owner | P1 |

### 6.4 Trainers
| Feature | Priority |
| --- | --- |
| Admin creates trainers/managers | P0 |
| Assign member ↔ trainer | P0 |
| Trainer dashboard (assigned members only) | P0 |
| Exercise plans (create, attach files) | P1 |

### 6.5 Health & progress
| Feature | Priority |
| --- | --- |
| Member health record (BP, conditions, injuries, meds, allergies, notes) | P1 |
| Weekly progress log (weight, measurements, photos, notes) | P1 |
| Trainer views assigned members' health/progress | P1 |

> Health records are sensitive PII. They are **P1, not P0** — ship the money-making core first, add health once tenancy and auth are battle-tested. See TRD §8 (data protection).

### 6.6 Communication
| Feature | Priority |
| --- | --- |
| Trainer ↔ member chat (realtime) | P1 |
| File sharing in chat (plans, PDFs, photos) | P1 |
| Push notifications | P1 |

### 6.7 AI & automation (Elite differentiators)
| Feature | Priority |
| --- | --- |
| In-app AI fitness coach (safe, non-medical) | P2 |
| Social-media (WhatsApp/Instagram) inbound lead AI | P2 |
| Owner summary digests | P2 |

## 7. MVP definition (read this twice)

You are one person. The fastest path to a *paying* customer is the only path that matters. **MVP = the smallest thing a gym owner will pay for.**

**MVP scope (target: shippable, single gym paying):**
1. Gym onboarding + owner account.
2. **Stripe subscription** so the gym can actually pay you (even one plan to start).
3. Auth + roles + airtight `gym_id` RLS isolation.
4. Member CRUD + directory + search.
5. Member fee tracking (paid/unpaid/overdue) + owner revenue-at-a-glance.
6. Trainer accounts + member assignment + trainer dashboard.

**Explicitly NOT in MVP** (ship later, and say no to yourself when tempted):
- Chat, realtime, file sharing
- Health records
- Progress photos
- AI coach
- Social-media lead AI
- Advanced reports
- A web admin dashboard (mobile-first; you can use Supabase Studio for admin at first)

Rationale: chat/health/AI are what make members *like* the app, but billing + member + fee tracking are what make the **owner pay**. Build the wallet-opener first. Everything in §6.5–6.7 is a retention/upsell layer you add once you have revenue and validated tenancy.

## 8. Key user flows (MVP)

1. **Gym signs up** → owner creates account → enters card → gym is `active` → owner lands on dashboard.
2. **Owner/manager adds member** → member account created → member receives login credentials (automated message) → member can log in.
3. **Manager assigns member to trainer** → both notified → trainer sees member on dashboard.
4. **Manager records fee** as paid/unpaid → owner's overdue list and revenue number update.
5. **Subscription lapses** (card fails) → gym moves to `past_due` → grace period → if unpaid, access suspended.

## 9. Success metrics

**Business (the ones that matter):**
- # of paying gyms (logo count) and MRR.
- Gym churn rate (target < 5%/mo early).
- Time-to-first-paying-gym (your survival clock).

**Product/engagement (leading indicators):**
- Active members per gym (DAU/MAU per tenant).
- % of fees tracked through the app vs off-platform.
- Manager time-to-add-member (target < 60s).

**Reliability (the trust metric — you're selling reliability to owners):**
- Uptime (target 99.9%).
- p95 API latency (target < 300ms for core reads).

## 10. Out of scope (project-wide, not just MVP)

- Wearable/hardware integrations, door-access control, POS/retail.
- Nutrition planning beyond simple notes.
- Native web app (the mobile app is the product; an owner web dashboard is a *maybe*-later P2).
- Anything requiring you to give medical advice. The AI coach gives general fitness guidance with disclaimers, never diagnosis or treatment.

## 11. Risks & honest constraints

| Risk | Reality | Mitigation |
| --- | --- | --- |
| Scope is enormous for one person | This is a 12+ month build at full scope | Ruthless MVP (§7); ship to revenue before adding modules |
| Tenant data leak | Catastrophic — you'd be leaking competitors' data to each other | RLS on every table + automated isolation tests (TRD §4) before any real customer |
| Health data liability | Storing member medical info has legal weight | Keep health P1; minimize what you store; encrypt; document a data policy (TRD §8) |
| You are the single point of failure | Sick/asleep = outage | Start on **managed Supabase** so infra isn't your job; monitoring + alerts |
| Building UI for 4 roles is a lot | Each role is essentially its own app | Reuse components; share screens where roles overlap; build member + manager flows first |

## 12. Open product decisions (resolve before/within MVP)

- [ ] Pricing numbers per plan (needs market input).
- [ ] Do you onboard gyms manually at first (white-glove) or self-serve from day one? (Recommend manual for first ~10 gyms — you learn faster.)
- [ ] Credential delivery channel for new members: push? WhatsApp? email? SMS? (Affects which n8n workflow is P0-adjacent.)
- [ ] Jurisdiction(s) you'll sell into first — determines data-protection obligations.
