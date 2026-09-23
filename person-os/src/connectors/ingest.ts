import { randomUUID } from "node:crypto";
import { HEXACO_FIELDS, SCHWARTZ_FIELDS, CONNECTOR_VERSION, mapInstrumentScores } from "../domain/instruments.js";
import type {
  EpistemicStatus,
  IdentityMapping,
  Provenance,
  SourceExport,
  SyncResult,
} from "../domain/types.js";
import { allowlistedRecord, assertNoEmailJoin } from "./allowlist.js";

export interface AssessmentInsert {
  id: string;
  personId: string;
  sourceSystemId: string;
  externalIdentityId: string;
  instrument: string;
  instrumentVersion: string | null;
  administeredAt: string;
  importedAt: string;
  sourceRecordId: string;
  sourceTimestamp: string | null;
  epistemicStatus: EpistemicStatus;
  rawPayload: unknown;
  provenance: Provenance;
  scores: Array<{
    id: string;
    level: string;
    code: string;
    name: string;
    rawValue: number;
    normalizedValue: number | null;
    units: string;
    sourceField: string;
    epistemicStatus: EpistemicStatus;
    provenance: Provenance;
  }>;
}

export interface IngestStore {
  sourceSlug: string;
  sourceSystemId: string;
  mappings: IdentityMapping[];
  hasAssessment(sourceSystemId: string, sourceRecordId: string): boolean;
  insertAssessment(row: AssessmentInsert): void;
}

const CONNECTORS: Record<string, { name: string; catalog: typeof HEXACO_FIELDS }> = {
  hexaco_business: { name: "HexacoConnector", catalog: HEXACO_FIELDS },
  schwartz_business: { name: "SchwartzConnector", catalog: SCHWARTZ_FIELDS },
};

export function ingestExport(
  sourceExport: SourceExport,
  store: IngestStore,
  options: { epistemicStatus: EpistemicStatus },
): SyncResult {
  const connector = CONNECTORS[sourceExport.source_system];
  if (!connector || sourceExport.source_system !== store.sourceSlug) {
    return {
      status: "failed",
      sourceSystemId: store.sourceSystemId,
      recordsSeen: 0,
      recordsImported: 0,
      recordsSkipped: 0,
      skippedUnmapped: 0,
      skippedExisting: 0,
      unknownFields: [],
      error: `Unsupported or mismatched source_system '${sourceExport.source_system}'`,
      notes: "Export source_system must match the registered connector slug.",
    };
  }

  const active = store.mappings.filter(
    (mapping) => mapping.sourceSlug === store.sourceSlug && mapping.mappingStatus === "active",
  );
  if (active.length === 0) {
    return {
      status: "failed",
      sourceSystemId: store.sourceSystemId,
      recordsSeen: sourceExport.records.length,
      recordsImported: 0,
      recordsSkipped: sourceExport.records.length,
      skippedUnmapped: sourceExport.records.length,
      skippedExisting: 0,
      unknownFields: [],
      error: "No active identity mapping for this source. Fail-closed.",
      notes: "Create an explicit external_identities row before syncing.",
    };
  }

  const importedAt = new Date().toISOString();
  let recordsImported = 0;
  let skippedUnmapped = 0;
  let skippedExisting = 0;
  const unknownFields = new Set<string>();

  for (const record of sourceExport.records) {
    assertNoEmailJoin(record, store.mappings);
    const mapping = allowlistedRecord(record, store.mappings, store.sourceSlug);
    if (!mapping) {
      skippedUnmapped += 1;
      continue;
    }
    if (store.hasAssessment(store.sourceSystemId, record.source_record_id)) {
      skippedExisting += 1;
      continue;
    }

    const { mapped, unknownFields: unknown } = mapInstrumentScores(record.scores, connector.catalog);
    unknown.forEach((field) => unknownFields.add(field));

    const provenance: Provenance = {
      source_system: sourceExport.source_system,
      source_record_id: record.source_record_id,
      source_user_id: record.source_user_id,
      imported_at: importedAt,
      connector: connector.name,
      connector_version: CONNECTOR_VERSION,
      mapping_id: mapping.id,
    };

    store.insertAssessment({
      id: randomUUID(),
      personId: mapping.personId,
      sourceSystemId: store.sourceSystemId,
      externalIdentityId: mapping.id,
      instrument: record.instrument,
      instrumentVersion: record.instrument_version ?? null,
      administeredAt: record.administered_at,
      importedAt,
      sourceRecordId: record.source_record_id,
      sourceTimestamp: record.administered_at,
      epistemicStatus: options.epistemicStatus,
      rawPayload: record.raw ?? { scores: record.scores },
      provenance,
      scores: mapped.map((score) => ({
        id: randomUUID(),
        level: score.level,
        code: score.code,
        name: score.name,
        rawValue: score.raw_value,
        normalizedValue: score.normalized_value,
        units: score.units,
        sourceField: score.source_field,
        epistemicStatus: options.epistemicStatus,
        provenance: { ...provenance, source_field: score.source_field },
      })),
    });
    recordsImported += 1;
  }

  return {
    status: "success",
    sourceSystemId: store.sourceSystemId,
    recordsSeen: sourceExport.records.length,
    recordsImported,
    recordsSkipped: skippedUnmapped + skippedExisting,
    skippedUnmapped,
    skippedExisting,
    unknownFields: [...unknownFields],
    notes:
      skippedUnmapped > 0
        ? "Unmapped source users were counted and discarded. Their payloads were not stored."
        : "Allowlist held. Only mapped identities were imported.",
  };
}
