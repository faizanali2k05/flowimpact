# GymPro — System Architecture

**Version:** 1.0
**Status:** Living document
**Last updated:** 2026-06-27
**Companion docs:** `01-PRD.md`, `02-TRD.md`

> This replaces the two conflicting architecture diagrams in your originals (the raw Postgres+PostgREST+pgAdmin stack and the self-hosted-Supabase stack). The committed architecture is **Supabase-based** — see TRD ADR-001.

---

## 1. System context

```
                          ┌─────────────────────────────┐
                          │      Expo Mobile App        │
                          │   (iOS / Android, TS)       │
                          │  Roles: owner/manager/      │
                          │  trainer/member             │
                          └──────────────┬──────────────┘
                                         │ anon key + user JWT (HTTPS)
                                         │
              ┌──────────────────────────┼───────────────────────────┐
              │                          ▼                           │
              │                 ┌──────────────────┐                 │
              │   direct CRUD   │     SUPABASE     │   privileged    │
              │   (RLS-guarded) │   (managed)      │   ops           │
              │                 │                  │                 │
              │  ┌────────────► │  • Auth (GoTrue) │ ◄────────────┐  │
              │  │              │  • Postgres + RLS │              │  │
              │  │              │  • Realtime       │              │  │
              │  │              │  • Storage        │              │  │
              │  │              │  • Edge Functions │──┐           │  │
              │  │              └──────────────────┘  │           │  │
              │  │                                     │           │  │
              │  │            service-role (server)    │ private   │  │
              │  │                                     │ secret    │  │
              │  │                                     ▼           │  │
              │  │                          ┌────────────────────┐ │  │
              │  │                          │   n8n (VPS)        │ │  │
              │  │                          │  automation only   │ │  │
              │  │                          │  AI / messaging /  │ │  │
              │  │                          │  reminders / push  │ │  │
              │  │                          └─────────┬──────────┘ │  │
              │  │                                    │            │  │
              └──┼────────────────────────────────────┼────────────┘  │
                 │                                     │               │
                 │                                     ▼               │
                 │                       ┌──────────────────────────┐  │
                 │                       │     External services    │  │
                 │                       │  • Stripe (SaaS billing) │◄─┘
                 │                       │  • AI provider           │
                 │                       │  • Meta WhatsApp/IG       │
                 │                       │  • Expo Push API          │
                 │                       │  • Email/SMS provider     │
                 │                       └──────────────────────────┘
                 │
                 ▼
        Supabase Studio (admin) — your platform_owner surface, access-restricted
```

## 2. Components

| Component | Responsibility | Does NOT do |
| --- | --- | --- |
| **Expo app** | UI for 4 roles, direct RLS-guarded CRUD, holds only anon key + user JWT | Hold secrets, make trust decisions, talk to Stripe/AI directly |
| **Supabase Auth** | Identity, sessions, refresh, password reset | — |
| **Postgres + RLS** | Source of truth; tenant isolation by `gym_id`; permission enforcement | — |
| **Edge Functions** | Privileged/secret-bearing server logic: user creation, Stripe, calling n8n | Long-running jobs (push to n8n) |
| **Supabase Realtime** | Live chat delivery (RLS-respecting) | — |
| **Supabase Storage** | Photos, PDFs, attachments (signed URLs for private media) | — |
| **n8n (VPS)** | Automation: AI replies, reminders, social inbound, push fan-out | Own business data, decide permissions, store files long-term |
| **Stripe** | Gym subscriptions, cards, dunning | — |
| **Studio** | Admin/ops surface for you (platform_owner) | Be exposed publicly |

## 3. Key data flows

### 3.1 Gym onboarding + first payment (P0)
```
Owner (app) → Edge Function "create-gym-and-checkout"
   → create gym + owner profile (service-role)
   → Stripe: create customer + Checkout session
   ← Checkout URL → owner pays
Stripe → Edge Function "stripe-webhook"
   → upsert gym_subscriptions (status=active, period_end, sub_id)
Owner app → reads enabled modules → dashboard unlocked
```

### 3.2 Manager creates a member (P0)
```
Manager (app) → Edge Function "create-member"
   → Supabase Admin createUser (service-role)
   → insert profile(role=member, gym_id) + membership
   → call n8n /app-event {member_created} with private secret
n8n → send login credentials (push/WhatsApp/email)
Member → logs in via Supabase Auth → member dashboard
```

### 3.3 Read members (P0) — direct, RLS-guarded
```
App (user JWT, anon key) → Supabase: select from memberships where gym_id = ...
Postgres RLS: returns rows only for auth.gym_id() (or all if platform_owner)
← JSON → app renders directory
```

### 3.4 Record/track a fee (P0)
```
Manager (app) → Supabase: insert/update payments (RLS: same gym, manager/admin)
Owner dashboard → select payments where gym_id=... and status='overdue'
(Later) scheduled n8n fee-reminder job → push/WhatsApp to overdue members
```

### 3.5 Trainer ↔ member chat (P1)
```
Member (app) → Supabase: insert message (RLS: must belong to chat)
Supabase Realtime → pushes new row to the other party (RLS-filtered)
File: upload to Storage → store signed URL in messages.file_url
```

### 3.6 In-app AI coach (P2)
```
Member (app) → Edge Function "ai-chat" (authn + gym_id + module 'ai_chat' enabled?)
   → n8n /ai-chat with private secret + member context
n8n → AI provider → safe, non-medical reply + disclaimer
← reply → app
```

## 4. Tenancy enforcement architecture (the core promise)

Defense in depth — three layers, the first two are authoritative:

1. **Postgres RLS (authoritative).** Every business table: `ENABLE` + `FORCE` RLS, deny-by-default, predicates keyed on `auth.gym_id()` / role / assignment. `gym_id` and `role` arrive via JWT claims set by the auth hook.
2. **Edge Functions (authoritative for privileged paths).** Re-verify auth, gym, role, subscription status, and module-enabled before doing anything with the service-role key or calling n8n.
3. **Frontend route guards (UX only, NOT security).** Hide screens by role/module for a clean experience; never rely on them for protection.

**CI gate:** the tenant-isolation test suite (TRD §4.5) must pass before any deploy. Two seeded gyms; assert zero cross-tenant leakage across all tables/operations/roles. This is the single most important automated check in the system.

## 5. Deployment topology

### Phase 0 — MVP (recommended start)
```
Supabase Cloud (managed)  ──  Postgres, Auth, Realtime, Storage, Edge Functions
Stripe                     ──  SaaS billing
n8n on a small VPS         ──  behind Caddy/Nginx TLS; editor on VPN/IP-allowlist
Expo / EAS                 ──  builds + OTA updates; app store distribution
```
Why: zero database ops, fastest path to a paying gym, founder isn't on-call for infra.

### Phase 1+ — optional self-host (only if margins demand)
```
VPS (Docker):
  reverse-proxy/  (Caddy or Nginx, TLS)
  supabase/       (official self-hosted compose: ~10 services)
  n8n/
  backups/        (Postgres dumps + storage backups → offsite/object storage)
Domains:
  api.<domain>     → Supabase API gateway (Kong)
  studio.<domain>  → Studio (VPN / basic auth / Cloudflare Access only)
  hooks.<domain>   → n8n production webhooks
  n8n.<domain>     → n8n editor (locked down)
```
Migration from managed → self-hosted is straightforward because the platform is identical; you change connection targets and operate the stack yourself. Do this deliberately, not by default.

## 6. Why this shape (vs your originals)

- The original "raw Postgres + PostgREST + pgAdmin + hand-rolled JWT login" stack is **lighter but wrong for this product**: you'd hand-build auth, storage, and realtime — exactly the things Supabase gives you — and hand-rolled auth is a tenant-data-leak risk you cannot afford while selling to competing gyms.
- The "self-hosted Supabase from day one" stack is **right platform, wrong timing** for a solo founder. Same platform, but you take on ~10 containers of ops and 24/7 on-call before you have revenue. Start managed.
- n8n stays exactly where your blueprint put it conceptually — automation — but is now firmly **behind** Edge Functions so secrets and authority never reach the client.

## 7. Scaling path

| Stage | Trigger | Move |
| --- | --- | --- |
| **S0** | MVP, first paying gyms | Managed Supabase + n8n VPS. Indexes on `gym_id`/hot FKs. |
| **S1** | More gyms, read-heavy dashboards | Lean on Supabase connection pooling; add composite indexes; cache hot reads in the app (TanStack Query). |
| **S2** | Cost or control pressure | Evaluate self-hosted Supabase on a right-sized VPS; add read replica for reporting. |
| **S3** | Large scale / heavy reporting | Connection pooler (pgBouncer/Supavisor), read replicas, possibly separate analytics store. |
| **S4** | Enterprise/compliance tenant | Consider DB-per-gym for that tenant; multi-region only if genuinely required. |

Do not pre-build S3/S4. Premature scaling is how solo SaaS projects die before reaching customers.

## 8. Cross-cutting concerns

- **Config/secrets:** anon key in app; service-role/Stripe/AI/n8n secrets only server-side (Edge Function secrets / VPS env).
- **Observability:** Sentry (app + Edge Functions), uptime+alerting on Supabase/n8n/Stripe-webhook function.
- **Backups/DR:** managed backups + independent periodic dumps; **restore tested monthly**; n8n workflow/credential backups.
- **Audit:** `audit_logs` for privileged actions (who/what/which gym/when).
- **Push:** Expo push tokens in `notification_tokens`; n8n fans out via Expo Push API.

## 9. Open architecture decisions

- [ ] Credential-delivery channel for new members (push vs WhatsApp vs email vs SMS) → fixes which n8n workflow is needed at MVP edge.
- [ ] Reverse proxy for n8n: Caddy (simpler TLS) vs Nginx (you already have Nginx notes).
- [ ] Whether to expose a thin owner **web** dashboard later (P2) or stay mobile-only.
- [ ] Region(s) for Supabase project(s) — pick closest to your first market for latency + any data-residency needs.
