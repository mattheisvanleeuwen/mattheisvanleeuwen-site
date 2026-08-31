# Person OS

Longitudinal computational model of a person. Phase 2: identity and connectors, plus native narrative, a goal graph, and daily check-ins.

This directory is self-contained. It is temporarily parked beside a public Wix site repository and should move to a private GitHub repository.

## What Phase 1 does

- Creates `person_n1`
- Registers source systems (HEXACO, Schwartz, and later-source placeholders)
- Maps only explicitly listed external IDs
- Ingests **fixture** owner exports
- Refuses other participants
- Displays a Person Profile with provenance
- Stores raw narrative documents, a goal graph (parent / contributes / conflicts), and append-only check-ins
- Does **not** query or modify production HEXACO or Schwartz databases

## Run

```bash
cd person-os
npm install
npm test
npm run dev
```

UI: `http://localhost:5173`  
API: `http://127.0.0.1:8787`

Use **Sync fixture export** on Personality and Values. Scores are labeled `fixture` and are not real assessments.

## Live owner ingest (not enabled)

1. Export only your own HEXACO / Schwartz records from the source apps.
2. Replace `PENDING_REAL_*` mappings in `config/identity.json` with the real source user ids.
3. Set those mappings to `active`.
4. `POST /api/sync/hexaco_business` with `{ "export": {…}, "useFixture": false }`.

Do not place live multi-user dumps in this public repository.

## Constitution

Start at `docs/CONSTITUTION.md`.
