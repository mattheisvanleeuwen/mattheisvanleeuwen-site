export const EPISTEMIC_STATUSES = [
  "raw_source",
  "normalized_observation",
  "self_report",
  "ai_inference",
  "hypothesis",
  "recommendation",
  "fixture",
] as const;

export type EpistemicStatus = (typeof EPISTEMIC_STATUSES)[number];

export const SCORE_LEVELS = ["domain", "facet", "value"] as const;
export type ScoreLevel = (typeof SCORE_LEVELS)[number];

export type MappingStatus = "pending" | "active" | "revoked";

export type ConnectionStatus =
  | "not_connected"
  | "connector_ready"
  | "connected_fixture"
  | "connected_live";

export interface Provenance {
  source_system: string;
  source_record_id: string;
  source_user_id: string;
  source_field?: string;
  imported_at: string;
  connector: string;
  connector_version: string;
  mapping_id: string;
}

export interface ExportScore {
  source_field: string;
  raw_value: number;
  level?: ScoreLevel;
  code?: string;
}

export interface ExportRecord {
  source_record_id: string;
  source_user_id: string;
  source_user_email?: string;
  administered_at: string;
  instrument: string;
  instrument_version?: string;
  scores: ExportScore[];
  raw?: unknown;
}

export interface SourceExport {
  source_system: string;
  exported_at: string;
  records: ExportRecord[];
}

export interface MappedScore {
  level: ScoreLevel;
  code: string;
  name: string;
  raw_value: number;
  normalized_value: number | null;
  units: string;
  source_field: string;
}

export interface IdentityMapping {
  id: string;
  personId: string;
  sourceSystemId: string;
  sourceSlug: string;
  externalId: string;
  mappingStatus: MappingStatus;
}

export interface SyncResult {
  status: "success" | "failed";
  sourceSystemId: string;
  recordsSeen: number;
  recordsImported: number;
  recordsSkipped: number;
  skippedUnmapped: number;
  skippedExisting: number;
  unknownFields: string[];
  error?: string;
  notes: string;
}
