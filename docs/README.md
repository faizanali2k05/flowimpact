# GymPro Documentation

The canonical doc set. Read in order; each answers a different question.

| Doc | Question it answers |
| --- | --- |
| [01-PRD.md](01-PRD.md) | **What** are we building and **why** (product, roles, MVP, business model). |
| [02-TRD.md](02-TRD.md) | **How**, technically (stack, multi-tenancy, RLS, data model, billing, security). |
| [03-ARCHITECTURE.md](03-ARCHITECTURE.md) | **System shape** (components, data flows, deployment topology, scaling). |
| [04-OPERATIONS.md](04-OPERATIONS.md) | **Setup & run** (env, Supabase/n8n setup, isolation testing, releases, self-host, troubleshooting). |

Related, outside `docs/`:

- [`../supabase/supabase.sql`](../supabase/supabase.sql) — authoritative database schema + RLS.
- [`../n8n-workflows/GYMPRO_N8N_SETUP.md`](../n8n-workflows/GYMPRO_N8N_SETUP.md) — n8n import & webhook setup.
- [`../README.md`](../README.md) — app quick-start.

## Doc consolidation note

The committed backend is **Supabase** (TRD ADR-001). Eight earlier docs described a
retired raw-Postgres + PostgREST + pgAdmin + hand-rolled-JWT stack and overlapping
blueprints. They have been merged: product/technical/architecture content folded into
`01`–`03`, and the still-useful setup/ops steps re-expressed against Supabase in `04`.
Removed as superseded duplicates: `ARCHITECTURE-TIMELINE`, `ENV-SETUP-TEMPLATE`,
`POSTGRESQL-VPS-SETUP`, `POSTGREST-API-GUIDE`, `QUICK-REFERENCE`, `TROUBLESHOOTING-GUIDE`,
`gympro-expo-n8n-blueprint`, `gympro-vps-saas-architecture`.
