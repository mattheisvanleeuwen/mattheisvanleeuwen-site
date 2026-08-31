CREATE TABLE IF NOT EXISTS persons (
  id TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  created_at TEXT NOT NULL,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS source_systems (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  kind TEXT NOT NULL,
  authority TEXT NOT NULL,
  connection_status TEXT NOT NULL,
  notes TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS external_identities (
  id TEXT PRIMARY KEY,
  person_id TEXT NOT NULL REFERENCES persons(id),
  source_system_id TEXT NOT NULL REFERENCES source_systems(id),
  external_id TEXT NOT NULL,
  external_email TEXT,
  mapping_method TEXT NOT NULL,
  mapping_status TEXT NOT NULL,
  confidence REAL,
  created_at TEXT NOT NULL,
  created_by TEXT NOT NULL,
  UNIQUE (source_system_id, external_id)
);

CREATE TABLE IF NOT EXISTS assessments (
  id TEXT PRIMARY KEY,
  person_id TEXT NOT NULL REFERENCES persons(id),
  source_system_id TEXT NOT NULL REFERENCES source_systems(id),
  external_identity_id TEXT NOT NULL REFERENCES external_identities(id),
  instrument TEXT NOT NULL,
  instrument_version TEXT,
  administered_at TEXT NOT NULL,
  imported_at TEXT NOT NULL,
  source_record_id TEXT NOT NULL,
  source_timestamp TEXT,
  epistemic_status TEXT NOT NULL,
  raw_payload TEXT,
  provenance TEXT NOT NULL,
  UNIQUE (source_system_id, source_record_id)
);

CREATE TABLE IF NOT EXISTS assessment_scores (
  id TEXT PRIMARY KEY,
  assessment_id TEXT NOT NULL REFERENCES assessments(id),
  level TEXT NOT NULL,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  raw_value REAL,
  normalized_value REAL,
  units TEXT,
  source_field TEXT NOT NULL,
  epistemic_status TEXT NOT NULL,
  provenance TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sync_runs (
  id TEXT PRIMARY KEY,
  source_system_id TEXT NOT NULL REFERENCES source_systems(id),
  started_at TEXT NOT NULL,
  finished_at TEXT,
  status TEXT NOT NULL,
  filter_policy TEXT NOT NULL,
  records_seen INTEGER NOT NULL DEFAULT 0,
  records_imported INTEGER NOT NULL DEFAULT 0,
  records_skipped INTEGER NOT NULL DEFAULT 0,
  skipped_unmapped INTEGER NOT NULL DEFAULT 0,
  skipped_existing INTEGER NOT NULL DEFAULT 0,
  error TEXT,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY,
  person_id TEXT NOT NULL REFERENCES persons(id),
  kind TEXT NOT NULL,
  title TEXT,
  body TEXT NOT NULL,
  occurred_at TEXT,
  recorded_at TEXT NOT NULL,
  epistemic_status TEXT NOT NULL,
  provenance TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS goals (
  id TEXT PRIMARY KEY,
  person_id TEXT NOT NULL REFERENCES persons(id),
  title TEXT NOT NULL,
  description TEXT,
  horizon TEXT NOT NULL,
  status TEXT NOT NULL,
  priority INTEGER,
  progress REAL,
  deadline TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  epistemic_status TEXT NOT NULL,
  provenance TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS goal_edges (
  id TEXT PRIMARY KEY,
  person_id TEXT NOT NULL REFERENCES persons(id),
  from_goal_id TEXT NOT NULL REFERENCES goals(id),
  to_goal_id TEXT NOT NULL REFERENCES goals(id),
  kind TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (from_goal_id, to_goal_id, kind)
);

CREATE TABLE IF NOT EXISTS goal_links (
  id TEXT PRIMARY KEY,
  goal_id TEXT NOT NULL REFERENCES goals(id),
  target_kind TEXT NOT NULL,
  target_ref TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS check_ins (
  id TEXT PRIMARY KEY,
  person_id TEXT NOT NULL REFERENCES persons(id),
  checked_in_at TEXT NOT NULL,
  recorded_at TEXT NOT NULL,
  mood INTEGER,
  energy INTEGER,
  stress INTEGER,
  focus INTEGER,
  motivation INTEGER,
  meaning INTEGER,
  social_connectedness INTEGER,
  confidence INTEGER,
  fatigue INTEGER,
  note TEXT,
  epistemic_status TEXT NOT NULL,
  provenance TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_scores_assessment ON assessment_scores(assessment_id);
CREATE INDEX IF NOT EXISTS idx_assessments_person ON assessments(person_id);
CREATE INDEX IF NOT EXISTS idx_identities_source ON external_identities(source_system_id, mapping_status);
CREATE INDEX IF NOT EXISTS idx_documents_person ON documents(person_id, recorded_at);
CREATE INDEX IF NOT EXISTS idx_goals_person ON goals(person_id, horizon);
CREATE INDEX IF NOT EXISTS idx_checkins_person ON check_ins(person_id, checked_in_at);
