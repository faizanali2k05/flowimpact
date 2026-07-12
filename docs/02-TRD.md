# GymPro — Technical Requirements Document (TRD)

**Version:** 1.0
**Status:** Living document
**Last updated:** 2026-06-27
**Companion docs:** `01-PRD.md` (what/why), `03-ARCHITECTURE.md` (system shape)

> This TRD resolves the contradiction across your original files. Those files described **two incompatible backends** (raw Postgres+PostgREST+pgAdmin vs self-hosted Supabase). **We commit to Supabase.** All raw-Postgres/PostgREST/pgAdmin material is retired (see §13, ADR-001).

---

## 1. Stack decision (committed)

| Layer | Choice | Why |
| --- | --- | --- |
| Client | Expo + React Native + TypeScript, Expo Router | One codebase, iOS+Android, file-based routing (already in your blueprint) |
| Backend platform | **Supabase** | Postgres + Auth + RLS + Realtime + Storage + Edge Functions in one product; RLS is purpose-built for multi-tenant |
| Hosting (start) | **Managed Supabase Cloud** | Removes ops/on-call; solo founder should not babysit ~10 containers |
| Hosting (later) | Self-hosted Supabase on VPS | Migrate only when unit economics demand it; path is clean |
| Privileged logic | Supabase **Edge Functions** | Server-side ops that must not run from the client (user creation, payments, calling n8n with secrets) |
| Automation | **n8n** on a VPS | Reminders, AI, messaging, webhooks — *not* a database, *not* an authority |
| SaaS billing | **Stripe** | Subscriptions, card handling, dunning |
| Server state (client) | TanStack Query | Caching/refetch (from blueprint) |
| Auth/session state | Zustand or Context | Lightweight (from blueprint) |
| Forms/validation | React Hook Form + Zod | Also reuse Zod to validate Edge Function / webhook payloads |

**What we are NOT doing, and why:**
- ❌ Hand-rolled `/rpc/login` + `/rpc/signup` (from `POSTGREST-API-GUIDE.md`). Rolling your own auth on a product holding other gyms' member health data is an unacceptable risk for a solo dev. Use **Supabase Auth**.
- ❌ pgAdmin as your admin surface. Use **Supabase Studio**.
- ❌ PostgREST as a separately-operated service. Supabase *includes* PostgREST under the hood — you get it for free.

## 2. Environments

| Env | Supabase project | Stripe | n8n |
| --- | --- | --- | --- |
| `local` | Supabase CLI (Docker) | Stripe test mode | local/n8n test URLs |
| `staging` | dedicated Supabase project | test mode | staging n8n |
| `production` | dedicated Supabase project | live mode | production n8n |

- **Never** share a Supabase project between staging and prod.
- Migrations live in version control (`supabase/migrations/`), applied via the Supabase CLI — not click-ops in Studio.
- Secrets (service-role key, Stripe secret, n8n shared secret, AI keys) live in Edge Function secrets / VPS env — **never** in the Expo bundle.

## 3. Multi-tenancy model

**Pattern:** single shared Postgres database, tenant isolation by `gym_id`, enforced by **Row-Level Security**.

Rules (non-negotiable):
1. Every business table has a non-null `gym_id uuid references gyms(id)`.
2. RLS is `ENABLE` + `FORCE` on every business table.
3. The Expo app uses only the **anon key**; the **service-role key** never leaves the server (Edge Functions).
4. The current user's `gym_id` and `role` are resolved from their `profiles` row (and surfaced into the JWT via a custom access-token hook — see §4.2), so policies don't need a subquery on every call.

Why shared-DB-with-RLS over DB-per-gym: far simpler to operate for a solo dev, and Postgres RLS is robust enough until you're very large. DB-per-gym is an option only at significant scale (architecture doc §7).

## 4. Authentication & authorization

### 4.1 Authentication
- **Supabase Auth (GoTrue)** handles signup, login, password reset, email verification, refresh tokens, session persistence.
- Member accounts are created **server-side** by a manager/admin via an Edge Function using the service-role key (Supabase Admin API `createUser`), then credentials are delivered via n8n. Members do **not** self-register.
- Mobile session persistence: Supabase JS client with `AsyncStorage` adapter + `react-native-url-polyfill`.

### 4.2 Authorization (roles)
- A `role` enum lives on `profiles`. Roles: `platform_owner`, `gym_admin`, `manager`, `trainer`, `member`.
- Use a **custom access token hook** (Supabase Auth Hook) to copy `gym_id` and `role` into the JWT claims at token-mint time. This lets RLS read `auth.jwt() ->> 'gym_id'` directly — fast, no per-query lookups.
- Frontend route guards (by role) are **UX only**. Every real check is in RLS and/or Edge Functions. Treat the mobile client as hostile.

### 4.3 Helper functions (define once, reuse in policies)

```sql
-- Current user's gym, taken from JWT claim set by the auth hook.
create or replace function auth.gym_id() returns uuid
language sql stable as $$
  select nullif(auth.jwt() ->> 'gym_id', '')::uuid
$$;

create or replace function auth.role_name() returns text
language sql stable as $$
  select coalesce(auth.jwt() ->> 'user_role', 'member')
$$;

create or replace function auth.is_platform_owner() returns boolean
language sql stable as $$
  select auth.role_name() = 'platform_owner'
$$;
```

### 4.4 Representative RLS policies

```sql
-- Members are visible to staff of the same gym; platform_owner sees all.
alter table memberships enable row level security;
alter table memberships force row level security;

create policy memberships_select on memberships
for select using (
  auth.is_platform_owner()
  or gym_id = auth.gym_id()
);

-- Only manager/admin of that gym can insert members.
create policy memberships_insert on memberships
for insert with check (
  gym_id = auth.gym_id()
  and auth.role_name() in ('gym_admin','manager')
);

-- A member can read ONLY their own health record; trainer can read assigned members'.
alter table health_records enable row level security;
alter table health_records force row level security;

create policy health_select on health_records
for select using (
  gym_id = auth.gym_id() and (
    -- the member themselves
    member_id = auth.uid()
    -- a manager/admin of the gym
    or auth.role_name() in ('gym_admin','manager')
    -- a trainer assigned to this member
    or exists (
      select 1 from trainer_assignments ta
      where ta.member_id = health_records.member_id
        and ta.trainer_id = auth.uid()
        and ta.active
    )
  )
);
```

### 4.5 Tenant-isolation testing (required before any real customer)
- Automated test suite that, for two seeded gyms A and B, asserts **every** business table returns zero cross-tenant rows for: select, insert (rejected), update (rejected), delete (rejected) as each role.
- This runs in CI. A failing isolation test blocks deploy. This is the most important test in the project — it is the technical form of your core product promise.

## 5. Data model

Consolidated and de-duplicated from your originals (which mixed `members` vs `memberships`, `billing` vs `payments`, etc.). One coherent model:

### 5.1 Tenant & identity
| Table | Key columns |
| --- | --- |
| `gyms` | `id`, `name`, `settings jsonb`, `created_at` |
| `profiles` | `id` (= `auth.users.id`), `gym_id`, `role`, `full_name`, `phone`, `photo_url`, `created_at` |

### 5.2 Membership & training
| Table | Key columns |
| --- | --- |
| `memberships` | `id`, `gym_id`, `member_id`→profiles, `type`, `status` (active/inactive), `joined_at`, `dob`, `gender`, `height`, `weight` |
| `trainer_profiles` | `id`, `gym_id`, `trainer_id`→profiles, `specialization`, `bio`, `schedule jsonb` |
| `trainer_assignments` | `id`, `gym_id`, `member_id`, `trainer_id`, `active bool`, `assigned_at`, `unassigned_at` |

### 5.3 Money (member fees — distinct from SaaS billing)
| Table | Key columns |
| --- | --- |
| `payments` | `id`, `gym_id`, `member_id`, `amount`, `currency`, `method`, `status` (paid/unpaid/overdue), `due_date`, `paid_at` |

### 5.4 Health, progress, plans (P1)
| Table | Key columns |
| --- | --- |
| `health_records` | `id`, `gym_id`, `member_id`, `blood_pressure`, `conditions jsonb`, `injuries jsonb`, `medications jsonb`, `allergies jsonb`, `notes`, `file_urls jsonb` |
| `progress_logs` | `id`, `gym_id`, `member_id`, `week_number`, `weight`, `measurements jsonb`, `completion_pct`, `notes`, `photo_urls jsonb`, `logged_at` |
| `exercise_plans` | `id`, `gym_id`, `trainer_id`, `member_id` (nullable for templates), `title`, `body jsonb`, `file_urls jsonb` |

### 5.5 Communication & ops (P1)
| Table | Key columns |
| --- | --- |
| `chats` | `id`, `gym_id`, `member_id`, `trainer_id`, `created_at` |
| `messages` | `id`, `gym_id`, `chat_id`, `sender_id`, `body`, `file_url`, `created_at` |
| `notification_tokens` | `id`, `gym_id`, `user_id`, `expo_token`, `platform`, `updated_at` |
| `audit_logs` | `id`, `gym_id`, `actor_id`, `action`, `target_table`, `target_id`, `data jsonb`, `created_at` |

### 5.6 SaaS control plane (P0 — the part your originals under-specified)
| Table | Key columns |
| --- | --- |
| `plans` | `id`, `code` (starter/pro/elite), `name`, `stripe_price_id` |
| `module_catalog` | `id`, `code`, `name`, `description` |
| `plan_modules` | `plan_id`, `module_code` — default modules per plan |
| `gym_subscriptions` | `id`, `gym_id`, `plan_id`, `stripe_customer_id`, `stripe_subscription_id`, `status` (trialing/active/past_due/canceled), `current_period_end` |
| `gym_modules` | `gym_id`, `module_code`, `enabled bool` — per-gym overrides on top of plan defaults |

**Indexing baseline:** index every `gym_id`, and the hot foreign keys (`member_id`, `trainer_id`, `chat_id`). Composite indexes for common filters, e.g. `(gym_id, status)` on `payments`, `(member_id, logged_at desc)` on `progress_logs`.

## 6. API & access strategy

Three lanes, used deliberately:

1. **Direct Supabase client (from app, RLS-protected)** — normal CRUD: read members, record a payment, post a chat message, submit progress, upload a file. Fast, no extra hop, RLS does the guarding.
2. **Edge Functions (server-side, service-role)** — anything privileged or secret-bearing:
   - Creating member/trainer/manager user accounts (Admin API).
   - Stripe: create checkout/customer, handle webhooks, update `gym_subscriptions`.
   - Calling **n8n** with the private shared secret.
   - Any action that must bypass RLS or must not trust client input.
3. **n8n (automation, behind your backend)** — reminders, AI chat, social-media replies, push fan-out. **Pattern:** `App → Edge Function (authn + gym_id + module/subscription check) → n8n (private secret) → external service`. Only low-risk prototypes (e.g. early AI chat) may call n8n directly with the user's JWT, and even then the n8n Webhook node must validate the JWT.

**Hard rule (fixes a risk in your blueprint):** the mobile app never holds AI keys, WhatsApp/Instagram tokens, the Stripe secret, the service-role key, or n8n admin creds. Those live only server-side.

### 6.1 n8n webhook contracts (kept from your blueprint, now gated)
- `POST /webhook/gympro/app-event` — generic event fan-out (`member_created`, `trainer_assigned`, `health_record_updated`, `progress_submitted`, `fee_updated`, `fee_due_reminder`).
- `POST /webhook/gympro/ai-chat` — in-app AI coach (returns reply + non-medical disclaimer).
- `POST /webhook/gympro/social-inbound` — WhatsApp/Instagram inbound lead AI.

Every payload is validated with Zod-equivalent at the n8n boundary, and (for production) is reached only after an Edge Function has verified auth, `gym_id`, role, active subscription, and that the relevant module is enabled.

## 7. Subscription & module enforcement (P0)

This is the machinery that makes it a *business*. Flow:

1. Owner subscribes → Edge Function creates Stripe customer + checkout → Stripe webhook → write `gym_subscriptions.status` + `stripe_subscription_id` + `current_period_end`.
2. **Effective modules for a gym** = `plan_modules` for the gym's plan, overridden by `gym_modules`. Expose via a `gym_enabled_modules(gym_id)` view/function.
3. **Frontend** fetches enabled modules after login and hides disabled screens/actions (UX).
4. **Backend** independently rejects actions for disabled modules or non-`active` subscriptions (authority). Suggested: an Edge Function guard + RLS predicates that also check subscription status for write paths.
5. **Dunning:** Stripe handles retries; on `past_due` → grace banner; on `canceled`/end-of-grace → reads may stay read-only or be blocked per policy, writes blocked.

## 8. Security & data protection

- RLS `ENABLE` + `FORCE` on every business table; deny-by-default (no permissive catch-all policies).
- Service-role key only in Edge Functions; rotate if leaked.
- All transport over HTTPS/TLS (managed Supabase gives this; n8n behind TLS reverse proxy).
- **Health records are sensitive PII.** Minimize what you store, restrict via RLS to member + assigned trainer + gym staff, and consider column-level encryption for the most sensitive fields. Write a short data-handling policy and an access/retention rule. (You're not a hospital, but storing BP/meds/conditions for other people's customers carries real obligations that vary by jurisdiction — confirm against where you sell. This is a flag, not legal advice.)
- Webhook auth: n8n webhooks require JWT/header auth or a signed shared secret; reject unauthenticated calls.
- Log privileged actions to `audit_logs` (who did what, to which gym, when).
- Validate all Edge Function and webhook input with Zod-equivalent before use.
- The AI coach must never give diagnosis/treatment; enforce in the system prompt and append a disclaimer to responses.

## 9. Realtime (chat — P1)

- Use **Supabase Realtime** on the `messages` table (Postgres changes / broadcast).
- RLS still applies to realtime — a member only receives messages for chats they belong to.
- File messages: upload to Supabase Storage, store the URL in `messages.file_url`.

## 10. Storage (P1)

- **Supabase Storage** buckets for: profile photos, progress photos, health-record attachments, workout PDFs.
- Bucket access governed by Storage RLS keyed on `gym_id`/ownership. Prefer signed URLs for private media (health/progress), not public buckets.

## 11. Observability, backups, DR

- **Managed Supabase**: automated backups (point-in-time on paid tiers) — verify your tier covers your RPO. Still take periodic logical dumps to independent storage; **test restore monthly**.
- Error monitoring: Sentry (or equivalent) in the Expo app and Edge Functions.
- Uptime monitoring + alerting on Supabase, n8n, and key Edge Functions.
- n8n VPS: its own backups (workflows + credentials) and TLS reverse proxy (Caddy/Nginx); keep the editor off the public internet (VPN/IP-allowlist/Cloudflare Access).

## 12. Non-functional requirements

| Attribute | Target |
| --- | --- |
| p95 latency, core reads | < 300 ms |
| p95 latency, writes | < 500 ms |
| Uptime | 99.9% |
| Tenant isolation | 100% (enforced + tested in CI) |
| Backup RPO | ≤ 24h (tighten with PITR as you grow) |
| Backup RTO | < 1h, restore tested monthly |
| Concurrent gyms (initial target) | dozens of gyms, hundreds–low-thousands of members total |

## 13. Architecture Decision Records (summary)

**ADR-001 — Backend platform: Supabase (not raw Postgres+PostgREST+pgAdmin).**
Context: original docs conflicted. Decision: Supabase. Rationale: native Auth/Realtime/Storage/Edge Functions are all required by the product; RLS is purpose-built for `gym_id` multi-tenancy; avoids hand-rolling auth (a security liability for a solo dev). Consequence: pgAdmin → Studio; PostgREST is internal; the raw-Postgres setup/troubleshooting docs are retired as primary references.

**ADR-002 — Managed Supabase first, self-host later.**
Rationale: solo founder shouldn't run ~10 containers on-call; managed removes the founder-as-SPOF risk. Revisit when margins justify self-hosting.

**ADR-003 — Shared DB + RLS multi-tenancy (not DB-per-gym).**
Rationale: simplest to operate at current scale; RLS is robust. Revisit DB-per-gym only at large scale or for a specific compliance/enterprise tenant.

**ADR-004 — n8n is automation only, behind Edge Functions.**
Rationale: keeps secrets server-side and authority in Postgres/Edge Functions; n8n never owns business state or permission decisions.

**ADR-005 — Stripe for SaaS billing.**
Rationale: subscriptions, card compliance, dunning solved; we only store references + status, never card data.

## 14. Build order (engineering)

1. Supabase project + CLI + migrations skeleton; `gyms`, `profiles`, roles, auth hook.
2. RLS on core tables + **tenant-isolation test suite in CI** (gate everything on this).
3. Edge Function: server-side user creation; Expo auth + role routing.
4. Member CRUD + directory (direct client, RLS).
5. Member fee tracking (`payments`) + owner overdue/revenue views.
6. Stripe subscription + `gym_subscriptions` + module gating (P0 SaaS layer).
7. Trainer accounts + assignment + trainer dashboard.
8. *(P1)* Storage + progress logs + health records.
9. *(P1)* Realtime chat + file sharing + push (notification tokens + n8n fan-out).
10. *(P1)* n8n app-event + fee-reminder workflows.
11. *(P2)* AI coach, social-media lead AI, reports.
