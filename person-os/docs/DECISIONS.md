# Architectural decisions

## ADR-001 — Isolate Person OS from the Wix site

**Decision:** Implement Person OS in `/person-os` on a feature branch. Do not touch Wix pages or publish to `main`.

**Why:** The attached repo is a public Wix site. Merging Person OS into `main` would publish it onto the marketing site and expose a personal model in a public repository.

**Follow-up:** Create a private `person-os` GitHub repository and move this tree.

## ADR-002 — SQLite now, Postgres/Supabase later

**Decision:** Phase 1 persistence is a local SQLite file via sql.js.

**Why:** No hosted database or secrets exist in this environment. sql.js avoids native compilation.

**Trade-off:** No row-level security yet. Acceptable for single-process N-of-1. Schema stays SQL so a later Supabase migration is straightforward.

## ADR-003 — File-export connectors, not live production queries

**Decision:** HEXACO and Schwartz connectors read owner-scoped JSON exports. They do not connect to production.

**Why:** Live credentials are absent, and a broad read of those databases would copy other participants.

**Trade-off:** Phase 1 cannot display the owner's real scores until an export + real `external_id` is provided.

## ADR-004 — Fixture mappings for pipeline verification

**Decision:** Ship active mappings to `fixture_owner_hexaco` and `fixture_owner_schwartz`, and label ingested scores `fixture`.

**Why:** The first slice must prove identity filtering and provenance without pretending we have live owner records.

**Irreversible if ignored:** Importing fixture scores as `self_report` would contaminate the person model.

## ADR-005 — Cursor is the engineering environment; Lovable is a client

**Decision:** Person OS API and schema do not depend on Lovable.

**Why:** The owner asked for this explicitly. Lovable can later consume the same API.

## ADR-006 — No implicit email identity

**Decision:** Email never creates or completes a mapping.

**Why:** The same human has multiple emails; other people may share organizational domains; HEXACO and Schwartz may not share IDs.

## ADR-007 — Phase 2 is native data, not live source ingest

**Decision:** After Phase 1, implement narrative, the goal graph, and daily check-ins before connecting production HEXACO/Schwartz.

**Why:** Live ingest is blocked on owner `external_id` values and a scoped export. Native data does not require those credentials and is the rest of the stated first MVP.

## ADR-008 — Declared / narrated / experienced stay unreconciled

**Decision:** Goals, documents, and check-ins are separate tables and separate UI sections. The profile shows counts; it does not merge them into one “true self”.

**Why:** Disagreement is a future analytic object, not a data-cleaning problem.

## ADR-009 — Goals are mutable; check-ins and documents are append-only

**Decision:** Goal status and progress may be updated in place. Check-ins and narrative documents are insert-only.

**Why:** A goal is a living declared object. A check-in is a timestamped measurement. Overwriting a check-in would destroy the longitudinal series. Goal revision history can be added later without changing this contract.
