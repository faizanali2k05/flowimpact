# GymPro — Operations & Setup Runbook

**Version:** 1.0
**Status:** Living document
**Companion docs:** `01-PRD.md`, `02-TRD.md`, `03-ARCHITECTURE.md`

> This runbook consolidates every setup/ops note that used to live in the retired
> raw-Postgres docs (`POSTGRESQL-VPS-SETUP`, `POSTGREST-API-GUIDE`, `QUICK-REFERENCE`,
> `TROUBLESHOOTING-GUIDE`, `ARCHITECTURE-TIMELINE`, `ENV-SETUP-TEMPLATE`, and the two
> original `gympro-*` blueprints). Per **TRD ADR-001** the committed backend is
> **Supabase**, so all PostgREST/pgAdmin/hand-rolled-JWT material has been dropped and
> the still-useful operational steps re-expressed against Supabase.

---

## 1. Local development

```bash
npm install
npm run start        # Expo dev server
npm run start:phone  # LAN host for Expo Go on a physical device
npm run typecheck    # tsc --noEmit
```

Without `.env` values the app runs in **demo mode**: pick any role on the login screen
and explore a fully interactive workspace backed by the in-memory store (`lib/store.ts`).
No backend is required to demo the product.

## 2. Environment variables

Only **public** Expo values belong in the client bundle. Create `.env` from
`.env.example`:

```bash
EXPO_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
EXPO_PUBLIC_N8N_BASE_URL=https://hooks.yourdomain.com
```

**Never** put these in the app: service-role key, Stripe secret, AI provider keys,
Meta/WhatsApp tokens, n8n admin credentials. They live only in Edge Function secrets
or on the n8n VPS (TRD §2, §6).

## 3. Supabase setup (the committed backend)

1. Create a Supabase project (managed cloud — ADR-002).
2. Open **SQL Editor** and run `supabase/supabase.sql` once. It creates the schema,
   enum types, module/plan seed data, RLS policies, helper functions, and the
   `on_auth_user_created` signup trigger. **`supabase/supabase.sql` is the
   authoritative schema** — the TRD §5 table list is the design intent; the SQL file is
   what actually ships.
3. Copy the project URL and anon key into `.env`.
4. Sign up from the app → the trigger provisions a gym, enables all modules, and creates
   a `gym_admin` profile.

Admin/ops surface is **Supabase Studio** (not pgAdmin). Keep Studio access restricted to
you (the `platform_owner`).

## 4. n8n automation

Import `n8n-workflows/workflow.json` and follow `n8n-workflows/GYMPRO_N8N_SETUP.md`.
The client helpers live in `lib/n8n.ts` (`sendAiChatMessage`, `sendAppEvent`). Webhook
paths: `/webhook/gympro/ai-chat`, `/webhook/gympro/app-event`,
`/webhook/gympro/social-inbound`.

Production pattern (TRD §6, ADR-004):
`App → Edge Function (auth + gym_id + module/subscription check) → n8n (private secret) → external service`.

## 5. Tenant-isolation testing (required before any real customer)

Per TRD §4.5 / Architecture §4 — the single most important automated check:
seed two gyms A and B, then assert **zero** cross-tenant rows for select, and rejected
insert/update/delete, for every business table as each role. Wire this into CI and gate
deploys on it.

## 6. Building & releasing (EAS)

```bash
npm install -g eas-cli
eas login
eas build:configure
npx expo install expo-dev-client
eas build --platform android
eas build --platform ios
```

## 7. Phase 1+ — optional self-hosting (future, only if margins demand)

Start on **managed Supabase** (ADR-002). Migrate to self-hosted **Supabase** (not raw
Postgres) only when unit economics justify the ops burden. Topology (Architecture §5):

```
VPS (Docker):
  reverse-proxy/   Caddy or Nginx, TLS (Let's Encrypt / certbot)
  supabase/        official self-hosted compose (~10 services)
  n8n/             behind TLS, editor on VPN / IP-allowlist
  backups/         Postgres dumps + storage backups → offsite object storage
Domains:
  api.<domain>     → Supabase API gateway (Kong)
  studio.<domain>  → Studio (locked down: VPN / Cloudflare Access)
  hooks.<domain>   → n8n production webhooks
  n8n.<domain>     → n8n editor (locked down)
```

Operational essentials carried over from the retired VPS docs:

- **Firewall (ufw):** allow 22/80/443 only; database port never public.
- **TLS:** `certbot --nginx` (or Caddy auto-TLS); test renewal with `--dry-run`.
- **Backups:** nightly `pg_dump | gzip` on a cron, 30-day retention, **restore tested
  monthly** (TRD §11). Back up n8n workflows + credentials too.
- **Monitoring:** uptime + alerting on Supabase API, n8n, and the Stripe-webhook Edge
  Function; Sentry in the app and Edge Functions.

Migration from managed → self-hosted is a connection-target change because the platform
is identical. Do it deliberately, not by default.

## 8. Troubleshooting quick hits

| Symptom | Check |
| --- | --- |
| App stuck in demo mode | `EXPO_PUBLIC_SUPABASE_URL` / `_ANON_KEY` missing or blank in `.env`; restart Expo after editing `.env`. |
| Login works but no data | RLS: confirm the user's `profiles` row has the right `gym_id`/`role`; confirm `supabase.sql` ran fully. |
| Signup error | The `on_auth_user_created` trigger or `gyms`/`profiles` insert failed — check Supabase logs. |
| AI chat returns demo text | `EXPO_PUBLIC_N8N_BASE_URL` not set, or the n8n workflow isn't active. |
| `tsc` deprecation error | Keep `ignoreDeprecations` aligned with the installed TypeScript major (5.x → `"5.0"`). |
