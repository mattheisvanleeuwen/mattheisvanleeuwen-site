# Lovable bootstrap prompt

Use this as the **first message** of a **new** Lovable project named `person-os`.

Do not paste it into the HEXACO app, the Schwartz app, or the public homepage.

Create a **new Supabase project** for this app. Do not attach the HEXACO or Schwartz databases.

---

## Prompt to paste

```
Build Person OS: a private longitudinal person model for one user (N-of-1), architected so it can later become a multi-user product.

This is NOT a chatbot, life coach, mood dashboard, or personality-test app.
This is NOT my public homepage.
This is NOT a rebuild of my existing HEXACO or Schwartz Values applications.

Those two apps already exist as separate production systems with many other users. Treat them as READ-ONLY external sources. Never query their databases. Never copy other people's assessments. Never modify their schema or UI.

Stack: React + TypeScript + Vite + Tailwind + shadcn/ui + a NEW Supabase project (Auth + Postgres + RLS). English UI. Clarity over visual complexity. Academic, calm, paper-like. Mobile-first.

AUTH
- Email magic link or email/password.
- After first login, create exactly one persons row for the signed-in user (person_n1 equivalent).
- All data scoped to auth.uid() via person_id. RLS on every table. Fail closed.

CORE IDEA
One shared Person Model. Modules are views of the same person, not separate mini-apps.

Distinguish four aspects and do NOT auto-reconcile them:
- Declared self: goals + questionnaire scores
- Narrated self: raw documents
- Experienced self: daily check-ins
- Observed self: later behavioral sources (placeholder only)

EPISTEMIC RULE (non-negotiable)
Every meaningful row has epistemic_status. Allowed values:
raw_source | normalized_observation | self_report | ai_inference | hypothesis | recommendation | fixture

Questionnaire scores and anything the user types are self_report.
Never store AI text as if it were an observation or a score.
Never add an "interpretation" field on check-ins or documents.
If you generate helper copy in the UI, do not persist it.

PROVENANCE
Assessments and native entries store a provenance JSON:
source_system, source_record_id or method, imported_at or recorded_at, connector or writer.
Never overwrite a historical assessment because a newer one arrived. Append only.
Check-ins and documents are append-only. Goals may update status/progress in place.

PHASE 1 DATA MODEL (create these tables, nothing more)

persons
- id uuid pk
- user_id uuid unique references auth.users
- display_name text
- created_at timestamptz
- notes text

source_systems
- id uuid pk
- slug text unique
- name text
- kind text
- authority text
- connection_status text
  (not_connected | connector_ready | connected_fixture | connected_live)
- notes text

external_identities
- id uuid pk
- person_id uuid
- source_system_id uuid
- external_id text
- external_email text null
- mapping_method text default 'manual'
- mapping_status text (pending | active | revoked)
- unique(source_system_id, external_id)
Email is NEVER a join key. Only explicit external_id mappings.

assessments
- id uuid pk
- person_id, source_system_id, external_identity_id
- instrument text
- instrument_version text
- administered_at timestamptz
- imported_at timestamptz
- source_record_id text
- epistemic_status text
- raw_payload jsonb
- provenance jsonb
- unique(source_system_id, source_record_id)

assessment_scores
- assessment_id, level (domain|facet|value), code, name
- raw_value, normalized_value, units, source_field
- epistemic_status, provenance jsonb

sync_runs (audit of imports)

documents (narrated self, raw text)
- kind: narrative | autobiographical | life_event | self_defining_memory | identity | role | possible_self | turning_point | relationship | belief | reflection
- title, body (required raw text), occurred_at, recorded_at
- epistemic_status = self_report

goals (declared self; a graph, not a todo list)
- title, description, horizon (life|yearly|quarterly|monthly|weekly|daily)
- status (drafted|active|paused|completed|abandoned)
- priority 1-5, progress 0-1, deadline

goal_edges
- from_goal_id, to_goal_id, kind (parent|contributes|conflicts)
- reject self-edges and parent/contributes cycles

goal_links
- optional link from a goal to a Schwartz value code (e.g. SD, BE)

check_ins (experienced self, append-only)
optional integers 0-10: mood, energy, stress, focus, motivation, meaning, social_connectedness, confidence, fatigue
optional note: "Anything important today?"
require at least one rating or a note
epistemic_status = self_report
NO interpretation column

SEED source_systems (placeholders, do not implement live APIs):
hexaco_business (connector_ready) — HEXACO-PI-R domains H E X A C O + 24 facets
schwartz_business (connector_ready) — Schwartz 10 values SD ST HE AC PO SE CO TR BE UN
person_os_native (connected_live)
oura, activitywatch, android_usage, gmail, google_calendar, information_diet, work_activity, decisions, experiments — not_connected

HEXACO / SCHWARTZ INGEST (safe only)
Do not connect to production.
Add a JSON import on the Personality and Values sections:
- paste/upload an export { source_system, records: [{ source_record_id, source_user_id, administered_at, instrument, scores: [{ source_field, raw_value }] }] }
- import ONLY if source_user_id matches an active external_identities.external_id for that source
- skip and do not store unmapped records
- map common field aliases (honesty_humility_score → H, sincerity → H-Sinc, self_direction → SD, etc.)
- if no mapping exists, show “mapping required” and do not import
Ship one clearly labeled FIXTURE mapping + fixture export (all HEXACO 3.0, all Schwartz 4.0) so the pipeline can be demonstrated. Badge fixture data as fixture, never as the user’s real scores.

UI — single Person Model page (plus simple auth screens)

Header: Person OS. One sentence: one person, many sources, explicit provenance.

Sections, in this order:
1. Identity — person id, display name, source mappings (manual external_id). Button to add/activate a mapping.
2. Self aspects — four cards: Declared / Narrated / Experienced / Observed with counts. Observed says “not connected”.
3. Narrative / roles — form + list of raw documents.
4. Goals — add goal (horizon, optional parent, optional value code). Add relation (parent / contributes / conflicts). Group by horizon. Progress slider. Status select.
5. Current state — today’s check-in form + last 7 check-ins. No AI summary.
6. Personality · HEXACO — connection badge, fixture/import, domain bars, expandable facets, provenance JSON.
7. Values · Schwartz — same pattern for 10 values.
8. Later sources — placeholder cards (Sleep/Oura, Digital behavior, Communication, Calendar, Experiments, Ask Person OS).
9. Sync audit — last import runs: seen / imported / skipped / unmapped.

Ask Person OS is a disabled placeholder. Do not call an LLM. Do not dump the database into a prompt.

ANTI-GOALS
- Do not rebuild HEXACO or Schwartz questionnaires
- Do not connect other Lovable/Supabase projects
- Do not use email to merge identities
- Do not overwrite historical assessments
- Do not add sentiment analysis
- Do not add a chatbot
- Do not add Oura/Gmail/calendar live integrations yet
- Do not create hundreds of tables
- Do not make a colorful generic life dashboard

When the first version runs: I can sign in, see one person, add narrative/goals/check-ins, import a fixture HEXACO and Schwartz export with provenance, and see unmapped imports refused.
```
