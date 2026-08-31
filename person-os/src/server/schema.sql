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

CREATE INDEX IF NOT EXISTS idx_scores_assessment ON assessment_scores(assessment_id);
CREATE INDEX IF NOT EXISTS idx_assessments_person ON assessments(person_id);
CREATE INDEX IF NOT EXISTS idx_identities_source ON external_identities(source_system_id, mapping_status);
