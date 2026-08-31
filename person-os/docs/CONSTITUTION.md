# Person OS Constitution

This is the product constitution. Later sessions should treat it as binding unless a later ADR in `DECISIONS.md` supersedes a specific clause.

Person OS is a longitudinal computational model of one person, not a chatbot, dashboard, or generic coach. The first milestone is narrower: **can the system identify one person, ingest only that person's HEXACO and Schwartz records from independent sources, and display them with provenance?**

---

## A. Environment inventory

Inspected 2026-08-31 from the Cursor Cloud Agent attached to this workspace.

### What actually exists here

| Asset | Status | Notes |
| --- | --- | --- |
| GitHub repo `mattheisvanleeuwen/mattheisvanleeuwen-site` | Accessible | Public Wix/Velo site for mattheisvanleeuwen.nl. **Not** Person OS. Default branch publishes to the live Wix site. |
| Other GitHub repos | Not accessible | The agent token can only see this public site repo. |
| Person OS codebase | Did not exist | Created in `/person-os` on a feature branch so Wix pages are untouched. |
| Local databases | None | No Postgres, Docker, or Supabase CLI. Node 22 and SQLite are available. |
| Environment secrets | None | No HEXACO, Schwartz, Oura, Google, or Supabase credentials. |
| Lovable MCP | Unavailable | Requires desktop authentication. Cloud agent cannot complete that flow. |
| Google Drive / Calendar MCP | Unavailable | Same authentication limit. |
| Gmail MCP | Authenticated to personal Gmail | Used only to locate *system* URLs. Personal assessment attachments were not opened. |
| Business Lovable / production DBs | Not reachable | Read-only inspection of live HEXACO/Schwartz schemas was not possible. |

### Source systems discovered (read-only, incomplete)

**HEXACO (business, multi-user, authoritative for HEXACO raw data)**

- Separate production application. Do not rebuild or migrate it into Person OS.
- Origin: Lovable + GitHub + Supabase-family auth/RLS. Later hosting may be self-managed.
- Public product surface exists as a dedicated HEXACO app domain. It was not queryable from this environment at inspection time.
- Contains many participants. Person OS may ingest **only** an explicitly mapped owner identity.
- A paused personal-Gmail Supabase project named “HEXACO AI” was observed historically. It is not treated as the production source of truth.

**Schwartz Values (business, multi-user, authoritative for values raw data)**

- Confirmed by the owner as a separate live Lovable application.
- No URL, schema, or API was reachable from this environment.
- Same isolation rule: owner records only, after explicit identity mapping.

**This Wix site**

- Booking/profile marketing site. Irrelevant as a Person OS data source.
- **Do not implement Person OS inside Wix page code.**
- This public repo is a temporary scaffold. Person OS should move to a **private** dedicated repository as soon as one can be created.

### Identifiers observed (candidates, not mappings)

These emails are *hints*, not identity:

- Personal Cursor/Gmail principal: `mlvanleeuwen80@gmail.com`
- Business Lovable login mentioned by the owner: `mattheis@behaviourchange.com`
- Institutional: `mattheis.vanleeuwen@ru.nl`

HEXACO user IDs, Schwartz user IDs, and whether those systems share a login are **unknown**. They must not be inferred from email equality.

### Reusable pieces

- Psychological constructs (HEXACO-PI-R domains/facets; Schwartz 10 and 19) are reusable as ontology, not as source schemas.
- Lovable remains a possible later *client*, not the data layer.
- Gmail MCP is a future communication connector, not a Phase 1 source.

---

## B. Proposed system architecture

Grounded in what exists: no hosted Person OS database, no live source credentials, a public Wix repo, and two independent multi-user assessment products.

```
HEXACO app (authoritative, multi-user)     Schwartz app (authoritative, multi-user)
        │ read-only export / future scoped replica
        ▼
  Connector (allowlist + field map)
        │
        ▼
 Person OS store (local SQLite now → Postgres/Supabase later)
        │
        ▼
 Person Model views (Dispositional, Motivational, …)
        │
        ▼
 Minimal Profile UI  ·  later: specialist agents / MCP
```

**Phase 1 runtime**

- `person-os` TypeScript monopath: Express API + SQLite (sql.js) + Vite/React/Tailwind UI.
- Queries hit Person OS only. Connectors push inward on an explicit sync.
- No live queries against HEXACO or Schwartz.
- No Lovable runtime dependency.

**Why SQLite now, not Supabase**

Supabase is the likely later host (RLS, multi-user, Lovable connector). This environment has no project or secrets. Starting on a hosted DB would either invent credentials or block the vertical slice. The schema is written so a later Postgres migration is mechanical.

**Why file-export connectors first**

A live connector without an owner allowlist would be an uncontrolled copy of other people's assessments. Until a scoped read-only credential exists, the only safe ingest path is an owner-produced export that the connector still filters by mapped `external_id`.

---

## C. Person OS domain model

One Person. Many timestamped facts. Epistemic status on every fact.

### Phase 1 entities

- **Person** — canonical identity (`person_n1` for the N-of-1 owner).
- **SourceSystem** — registry of upstream systems and placeholders.
- **ExternalIdentity** — explicit `(source_system, external_id) → person` map.
- **Assessment** — one administration of one instrument. Never overwritten by a later administration.
- **AssessmentScore** — domain, facet, or value score with source field name retained.
- **SyncRun** — ingest audit: seen / imported / skipped / unmapped.

### Phase 2 entities

- **Document** — raw narrative material (roles, identities, events, reflections). Append-only self-report.
- **Goal** — declared pursuit with horizon, status, priority, progress, optional deadline.
- **GoalEdge** — `parent`, `contributes`, or `conflicts`. Cycles in parent/contributes are rejected.
- **GoalLink** — optional link from a goal to a value code or later identity document.
- **CheckIn** — lightweight daily ratings + optional note. Append-only. No interpretation column.

### Later entities (named, not created yet)

Observations, derived features, predictions, interventions, decisions, social edges, attention events, goal revision history.

### Higher-order views (logical, not tables)

Identity, Dispositional, Motivational, State, Attention, Behavioral, Social, Decision, Change. Phase 1 only materializes Dispositional (HEXACO) and Motivational (Schwartz values), plus a stub Identity card.

### Epistemic layers

`raw_source` · `normalized_observation` · `self_report` · `ai_inference` · `hypothesis` · `recommendation` · `fixture`

Questionnaire scores are `self_report` plus stored `raw_payload`. Fixture pipeline scores are `fixture` and must render as such. AI text is never stored as a score.

---

## D. Data ownership map

| Datum | Authoritative system | Person OS role |
| --- | --- | --- |
| HEXACO items, domains, facets, administration timestamps | HEXACO app | Normalized copy of *mapped owner only* |
| Schwartz items and value scores | Schwartz app | Same |
| Auth accounts in those apps | Those apps | External identity only |
| Person OS person id | Person OS | Canonical |
| Identity mappings | Person OS | Created manually |
| Narrative, goals, check-ins | Person OS (later) | Native |
| Oura / Health Connect | Wearable vendors (later) | Connector |
| Calendar / mail | Google (later) | Connector |
| AI interpretations | Person OS, never the source | Separate layer |

Person OS is not a backup of the business databases.

---

## E. Connector plan

### Contract

1. Read a source-shaped export (or later a scoped query).
2. Reject the run if no active mapping exists for that source.
3. Skip any record whose `source_user_id` is not on the allowlist.
4. Never persist skipped payloads.
5. Map source field names → Person OS instrument codes.
6. Insert a new `assessment` when `source_record_id` is new.
7. If `(source_system, source_record_id)` exists, skip (idempotent; no overwrite).
8. Write a `sync_run` row.

### Phase 1 connectors

- `HexacoConnector` — HEXACO-PI-R domains + 24 facets + optional altruism.
- `SchwartzConnector` — Schwartz 10 and refined 19.

### Later connectors (registered as placeholders)

Oura, ActivityWatch, Android usage, Gmail, Google Calendar, information diet, work activity, decisions, experiments.

### Live HEXACO/Schwartz (blocked)

Requires: owner `external_id` values, a read-only credential scoped to those IDs, and a written authorization to query production. Until then, connectors consume files only.

---

## F. Identity strategy

1. Create `person_n1` in Person OS.
2. Register source systems.
3. Create `external_identities` with `mapping_method = manual`.
4. Activate a mapping only when the owner confirms the upstream user id.
5. Sync allowlist = active mappings for that source. Nothing else.
6. Email, name, and Google login are hints, never join keys.
7. Do not assume HEXACO and Schwartz share a user id.

Phase 1 ships **fixture** mappings (`fixture_owner_hexaco`, `fixture_owner_schwartz`) so the pipeline can be verified without touching production. Replace them with real IDs before any live ingest.

---

## G. Repository structure

```
person-os/
  docs/                 constitution, ontology, connectors, ADRs
  config/identity.json  canonical person + mappings (no secrets)
  fixtures/             allowlisted demo exports + a rejected other-user export
  src/domain/           instruments, types
  src/connectors/       hexaco, schwartz, ingest, allowlist
  src/server/           sqlite schema, API, seed
  src/web/              Person Profile UI
  tests/                connector + isolation tests
```

This tree must become its own private GitHub repository. It is parked here only because the agent cannot create repos and must not publish Person OS onto the Wix `main` branch.

---

## H. Phase 1 schema

See `src/server/schema.sql`.

Phase 1: `persons`, `source_systems`, `external_identities`, `assessments`, `assessment_scores`, `sync_runs`.

Phase 2: `documents`, `goals`, `goal_edges`, `goal_links`, `check_ins`.

Still omitted: observations, embeddings, agent tables, goal revision history.

---

## I. Security boundaries

1. Business HEXACO/Schwartz DBs are out of process. Person OS never receives their service-role keys in Phase 1.
2. Connectors are fail-closed: no mapping → no import.
3. Unmapped records are counted and discarded, not stored.
4. Fixture data is labeled `epistemic_status = fixture`.
5. This public Wix repo must not receive live assessment JSON. Use a private repo or local-only `data/`.
6. Future multi-user Person OS needs person-level RLS. Phase 1 is single-process N-of-1.
7. Agents later get views, not raw tables, and never other participants' source data.

---

## J. Phase plan

| Phase | Vertical slice | Stop when |
| --- | --- | --- |
| **1** | Person + sources + mappings + HEXACO/Schwartz connectors + profile UI + provenance | Done (fixture path) |
| **2** | Native narrative + goal graph + daily check-in | Done |
| **3** | One live owner-scoped HEXACO/Schwartz sync (after credentials) | Blocked on owner IDs + export |
| **4** | Oura or calendar: desired / planned / lived | Not started |
| **5** | Predictions + interventions | Not started |
| **6** | Local agent runtime / MCP | Not started |

Phase 2 is the current vertical slice. Live source ingest still waits on explicit identity mappings.
