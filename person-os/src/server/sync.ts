import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ingestExport } from "../connectors/ingest.js";
import type { EpistemicStatus, SourceExport } from "../domain/types.js";
import { createSqliteStore, openDb, persist, rows, writeSyncRun } from "./db.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const fixturesDir = path.resolve(here, "../../fixtures");

export const FIXTURE_FILES: Record<string, string> = {
  hexaco_business: path.join(fixturesDir, "hexaco-owner.export.json"),
  schwartz_business: path.join(fixturesDir, "schwartz-owner.export.json"),
};

export async function syncSource(
  slug: string,
  sourceExport: SourceExport,
  epistemicStatus: EpistemicStatus = "fixture",
  dbPath?: string,
) {
  const db = await openDb(dbPath);
  const startedAt = new Date().toISOString();
  const store = createSqliteStore(db, slug);
  const result = ingestExport(sourceExport, store, { epistemicStatus });
  writeSyncRun(db, result, startedAt);

  if (result.status === "success" && result.recordsImported > 0) {
    const nextStatus = epistemicStatus === "fixture" ? "connected_fixture" : "connected_live";
    db.run("UPDATE source_systems SET connection_status = ? WHERE slug = ?", [nextStatus, slug]);
  }

  persist(db, dbPath);
  return result;
}

export function readFixture(slug: string): SourceExport {
  const file = FIXTURE_FILES[slug];
  if (!file) throw new Error(`No fixture registered for ${slug}`);
  return JSON.parse(fs.readFileSync(file, "utf8")) as SourceExport;
}

export async function sourceIntegrity(slug: string, dbPath?: string) {
  const db = await openDb(dbPath);
  const source = rows<{ id: string }>(db, "SELECT id FROM source_systems WHERE slug = ?", [slug])[0];
  const imported = rows(
    db,
    `SELECT a.source_record_id, ei.external_id
     FROM assessments a
     JOIN external_identities ei ON ei.id = a.external_identity_id
     WHERE a.source_system_id = ?`,
    [source?.id],
  );
  return {
    importedCount: imported.length,
    foreignIdentities: imported.filter((row) => {
      const id = (row as { external_id: string }).external_id;
      return !id.startsWith("fixture_owner_") && id !== "PENDING_REAL_HEXACO_USER_ID" && id !== "PENDING_REAL_SCHWARTZ_USER_ID";
    }),
  };
}
