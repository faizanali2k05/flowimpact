# Fitnuvio Codex starter

This pack reorganizes the earlier gym development baseline into **seven core Markdown specifications**, plus an initial Codex prompt and persistent repository instructions. It contains documentation and technical templates. The gym application has not been implemented in this documentation task.

## Product name

**Fitnuvio** is the recommended working brand. Pronunciation: fit-new-vee-oh. Descriptor: Gym Management Platform. Suggested tagline: Your entire gym, connected.

Checked on 16 October 2026: `fitnuvio.com` and `fitnuvio.app` returned available in an exact registrar lookup. The .com quote was USD 11.25 registration/renewal for one year, nonpremium. The .app quote was USD 14.99 registration and USD 15 renewal for one year, nonpremium. Instagram handle claimability and trademarks are **not confirmed**. No domain was purchased. See references/naming_check.txt.

## Start in Codex

1. Extract this folder into a new project, or copy it into an existing repository carefully. Open that project folder in your editor/Codex environment.
2. Keep `AGENTS.md` at the repository root. Read `CODEX_INITIAL_PROMPT.md` and paste its implementation prompt into Codex.
3. Let Codex build and verify the application in the milestone order in `docs/07_ROADMAP_AND_VPS_DEPLOYMENT.md`. No VPS login is required to start local implementation.

A short launch instruction is: **Read AGENTS.md and CODEX_INITIAL_PROMPT.md, then implement Fitnuvio in the documented milestone order and verify each working journey.**

## Seven specifications

| File | Purpose |
| --- | --- |
| [01_PRD.md](docs/01_PRD.md) | Product Requirements |
| [02_SRS_AND_BUSINESS_RULES.md](docs/02_SRS_AND_BUSINESS_RULES.md) | Software Requirements and Business Rules |
| [03_ARCHITECTURE.md](docs/03_ARCHITECTURE.md) | Architecture and Technology Stack |
| [04_DATABASE_DESIGN.md](docs/04_DATABASE_DESIGN.md) | Database Design |
| [05_API_AND_INTEGRATIONS.md](docs/05_API_AND_INTEGRATIONS.md) | API and Integration Specification |
| [06_SECURITY_AND_TESTING.md](docs/06_SECURITY_AND_TESTING.md) | Security and Quality Assurance |
| [07_ROADMAP_AND_VPS_DEPLOYMENT.md](docs/07_ROADMAP_AND_VPS_DEPLOYMENT.md) | Implementation Roadmap and VPS Deployment |

## Additional files

- `AGENTS.md`: persistent architecture and quality constraints for the future implementation repository.
- `CODEX_INITIAL_PROMPT.md`: ready-to-paste implementation request.
- `matrices/`: 41 requirements, 41 acceptance scenarios and the permission matrix.
- `contracts/openapi.yaml`: proposed 56-operation R1 API contract.
- `database/`: 54-table logical SQL draft, dictionary and runtime-grant notes.
- `diagrams/`: architecture and core entity Mermaid sources.
- `infra/`: Docker, Caddy, environment examples and deploy/backup/restore templates.
- `references/`: source URLs, domain check and expansion endpoint catalogue.

The seven documents contain all consolidated specification content; technical files remain separate so engineers can use them directly. API and schema drafts require review during implementation, and R3 adapters need real provider approvals/credentials. No application or deployment tests were performed in this task.
