import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import initSqlJs, { type Database } from "sql.js";
import type { AssessmentInsert, IngestStore } from "../connectors/ingest.js";
import type { IdentityMapping, SyncResult } from "../domain/types.js";
import { listNative } from "./native.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
export const DATA_DIR = path.join(root, "data");
export const DB_PATH = path.join(DATA_DIR, "person-os.sqlite");
const SCHEMA_PATH = path.join(here, "schema.sql");

let db: Database | null = null;

async function createEngine() {
  const wasmPath = path.join(root, "node_modules/sql.js/dist/sql-wasm.wasm");
  return initSqlJs({
    locateFile: () => wasmPath,
  });
}

export async function openDb(filePath = DB_PATH): Promise<Database> {
  if (db && filePath === DB_PATH) return db;
  const SQL = await createEngine();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const instance = fs.existsSync(filePath)
    ? new SQL.Database(fs.readFileSync(filePath))
    : new SQL.Database();
  instance.run(fs.readFileSync(SCHEMA_PATH, "utf8"));
  if (filePath === DB_PATH) db = instance;
  persist(instance, filePath);
  return instance;
}

export function persist(instance: Database, filePath = DB_PATH) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, Buffer.from(instance.export()));
}

export function closeDb() {
  db = null;
}

function rows<T extends Record<string, unknown> = Record<string, unknown>>(
  instance: Database,
  sql: string,
  params: unknown[] = [],
): T[] {
  const stmt = instance.prepare(sql);
  stmt.bind(params as never[]);
  const out: T[] = [];
  while (stmt.step()) out.push(stmt.getAsObject() as T);
  stmt.free();
  return out;
}

export function createSqliteStore(instance: Database, sourceSlug: string): IngestStore {
  const source = rows<{ id: string }>(instance, "SELECT id FROM source_systems WHERE slug = ?", [sourceSlug])[0];
  if (!source) throw new Error(`Unknown source system ${sourceSlug}`);

  const mappings = rows<{
    id: string;
    person_id: string;
    source_system_id: string;
    external_id: string;
    mapping_status: IdentityMapping["mappingStatus"];
  }>(
    instance,
    `SELECT ei.id, ei.person_id, ei.source_system_id, ei.external_id, ei.mapping_status
     FROM external_identities ei
     JOIN source_systems ss ON ss.id = ei.source_system_id
     WHERE ss.slug = ?`,
    [sourceSlug],
  ).map((row) => ({
    id: row.id,
    personId: row.person_id,
    sourceSystemId: row.source_system_id,
    sourceSlug,
    externalId: row.external_id,
    mappingStatus: row.mapping_status,
  }));

  return {
    sourceSlug,
    sourceSystemId: source.id,
    mappings,
    hasAssessment(sourceSystemId, sourceRecordId) {
      return (
        rows(instance, "SELECT id FROM assessments WHERE source_system_id = ? AND source_record_id = ?", [
          sourceSystemId,
          sourceRecordId,
        ]).length > 0
      );
    },
    insertAssessment(row: AssessmentInsert) {
      instance.run(
        `INSERT INTO assessments (
          id, person_id, source_system_id, external_identity_id, instrument, instrument_version,
          administered_at, imported_at, source_record_id, source_timestamp, epistemic_status, raw_payload, provenance
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          row.id,
          row.personId,
          row.sourceSystemId,
          row.externalIdentityId,
          row.instrument,
          row.instrumentVersion,
          row.administeredAt,
          row.importedAt,
          row.sourceRecordId,
          row.sourceTimestamp,
          row.epistemicStatus,
          JSON.stringify(row.rawPayload),
          JSON.stringify(row.provenance),
        ],
      );
      for (const score of row.scores) {
        instance.run(
          `INSERT INTO assessment_scores (
            id, assessment_id, level, code, name, raw_value, normalized_value, units, source_field, epistemic_status, provenance
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            score.id,
            row.id,
            score.level,
            score.code,
            score.name,
            score.rawValue,
            score.normalizedValue,
            score.units,
            score.sourceField,
            score.epistemicStatus,
            JSON.stringify(score.provenance),
          ],
        );
      }
    },
  };
}

export function writeSyncRun(
  instance: Database,
  result: SyncResult,
  startedAt: string,
) {
  instance.run(
    `INSERT INTO sync_runs (
      id, source_system_id, started_at, finished_at, status, filter_policy,
      records_seen, records_imported, records_skipped, skipped_unmapped, skipped_existing, error, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      crypto.randomUUID(),
      result.sourceSystemId,
      startedAt,
      new Date().toISOString(),
      result.status,
      "active_external_identity_allowlist",
      result.recordsSeen,
      result.recordsImported,
      result.recordsSkipped,
      result.skippedUnmapped,
      result.skippedExisting,
      result.error ?? null,
      result.notes,
    ],
  );
}

export function loadProfile(instance: Database) {
  const person = rows(instance, "SELECT * FROM persons LIMIT 1")[0];
  const sources = rows(instance, "SELECT * FROM source_systems ORDER BY name");
  const identities = rows(
    instance,
    `SELECT ei.*, ss.slug AS source_slug, ss.name AS source_name
     FROM external_identities ei JOIN source_systems ss ON ss.id = ei.source_system_id`,
  );
  const assessments = rows(
    instance,
    `SELECT a.*, ss.slug AS source_slug, ss.name AS source_name
     FROM assessments a JOIN source_systems ss ON ss.id = a.source_system_id
     ORDER BY a.administered_at DESC`,
  );
  const scores = rows(instance, "SELECT * FROM assessment_scores");
  const syncRuns = rows(instance, "SELECT * FROM sync_runs ORDER BY started_at DESC LIMIT 20");
  const native = listNative(instance);

  return {
    person,
    sources,
    identities,
    assessments: assessments.map((assessment) => ({
      ...assessment,
      provenance: JSON.parse(String((assessment as { provenance: string }).provenance)),
      raw_payload: JSON.parse(String((assessment as { raw_payload: string }).raw_payload)),
      scores: scores
        .filter((score) => (score as { assessment_id: string }).assessment_id === (assessment as { id: string }).id)
        .map((score) => ({
          ...score,
          provenance: JSON.parse(String((score as { provenance: string }).provenance)),
        })),
    })),
    syncRuns,
    ...native,
  };
}

export { rows };
