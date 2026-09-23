import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import hexacoOwner from "../fixtures/hexaco-owner.export.json";
import hexacoOther from "../fixtures/hexaco-other-user.export.json";
import schwartzOwner from "../fixtures/schwartz-owner.export.json";
import { ingestExport } from "../src/connectors/ingest.js";
import type { AssessmentInsert, IngestStore } from "../src/connectors/ingest.js";
import { closeDb, createSqliteStore, openDb, rows } from "../src/server/db.js";
import { seed } from "../src/server/seed.js";
import { syncSource } from "../src/server/sync.js";
import type { IdentityMapping, SourceExport } from "../src/domain/types.js";

function memoryStore(slug: string, mappings: IdentityMapping[]): IngestStore & { rows: AssessmentInsert[] } {
  const inserted: AssessmentInsert[] = [];
  return {
    sourceSlug: slug,
    sourceSystemId: `src_${slug}`,
    mappings,
    rows: inserted,
    hasAssessment(_sourceSystemId, sourceRecordId) {
      return inserted.some((row) => row.sourceRecordId === sourceRecordId);
    },
    insertAssessment(row) {
      inserted.push(row);
    },
  };
}

const ownerHexaco: IdentityMapping = {
  id: "map_hexaco_fixture",
  personId: "person_n1",
  sourceSystemId: "src_hexaco_business",
  sourceSlug: "hexaco_business",
  externalId: "fixture_owner_hexaco",
  mappingStatus: "active",
};

describe("HexacoConnector + SchwartzConnector", () => {
  it("maps HEXACO source column names to canonical domain and facet codes", () => {
    const store = memoryStore("hexaco_business", [ownerHexaco]);
    const result = ingestExport(hexacoOwner as SourceExport, store, { epistemicStatus: "fixture" });
    expect(result.status).toBe("success");
    expect(result.recordsImported).toBe(1);
    const codes = store.rows[0].scores.map((score) => score.code);
    expect(codes).toContain("H");
    expect(codes).toContain("H-Sinc");
    expect(codes).toContain("O-Unco");
    expect(store.rows[0].scores.every((score) => score.epistemicStatus === "fixture")).toBe(true);
    expect(store.rows[0].provenance.source_system).toBe("hexaco_business");
    expect(store.rows[0].provenance.source_record_id).toBe("hexaco_fixture_admin_001");
  });

  it("maps Schwartz aliases without inventing refined-19 values", () => {
    const store = memoryStore("schwartz_business", [
      {
        id: "map_schwartz_fixture",
        personId: "person_n1",
        sourceSystemId: "src_schwartz_business",
        sourceSlug: "schwartz_business",
        externalId: "fixture_owner_schwartz",
        mappingStatus: "active",
      },
    ]);
    const result = ingestExport(schwartzOwner as SourceExport, store, { epistemicStatus: "fixture" });
    expect(result.recordsImported).toBe(1);
    const codes = store.rows[0].scores.map((score) => score.code);
    expect(codes).toEqual(["SD", "ST", "HE", "AC", "PO", "SE", "CO", "TR", "BE", "UN"]);
  });

  it("never imports an unmapped other participant and never stores their payload", () => {
    const store = memoryStore("hexaco_business", [ownerHexaco]);
    const mixed: SourceExport = {
      source_system: "hexaco_business",
      exported_at: "2026-08-31T00:00:00.000Z",
      records: [...(hexacoOther as SourceExport).records, ...(hexacoOwner as SourceExport).records],
    };
    const result = ingestExport(mixed, store, { epistemicStatus: "fixture" });
    expect(result.recordsSeen).toBe(2);
    expect(result.recordsImported).toBe(1);
    expect(result.skippedUnmapped).toBe(1);
    expect(store.rows).toHaveLength(1);
    expect(store.rows[0].provenance.source_user_id).toBe("fixture_owner_hexaco");
    expect(JSON.stringify(store.rows)).not.toContain("user_other_9999");
    expect(JSON.stringify(store.rows)).not.toContain("someone.else@example.com");
  });

  it("is fail-closed when no active mapping exists", () => {
    const store = memoryStore("hexaco_business", [
      { ...ownerHexaco, mappingStatus: "pending" },
    ]);
    const result = ingestExport(hexacoOwner as SourceExport, store, { epistemicStatus: "fixture" });
    expect(result.status).toBe("failed");
    expect(store.rows).toHaveLength(0);
  });

  it("does not overwrite an existing source_record_id", () => {
    const store = memoryStore("hexaco_business", [ownerHexaco]);
    ingestExport(hexacoOwner as SourceExport, store, { epistemicStatus: "fixture" });
    const second = ingestExport(hexacoOwner as SourceExport, store, { epistemicStatus: "fixture" });
    expect(second.recordsImported).toBe(0);
    expect(second.skippedExisting).toBe(1);
    expect(store.rows).toHaveLength(1);
  });

  it("does not treat email as a join key", () => {
    const store = memoryStore("hexaco_business", [
      {
        ...ownerHexaco,
        externalId: "owner@example.com",
      },
    ]);
    const exportWithEmail: SourceExport = {
      ...hexacoOwner,
      records: [
        {
          ...hexacoOwner.records[0],
          source_user_id: "totally_different_id",
          source_user_email: "owner@example.com",
        },
      ],
    };
    expect(() => ingestExport(exportWithEmail, store, { epistemicStatus: "fixture" })).toThrow(
      /Email must not be used/,
    );
    expect(store.rows).toHaveLength(0);
  });
});

describe("sqlite isolation", () => {
  const dbPath = path.join(mkdtempSync(path.join(tmpdir(), "person-os-")), "test.sqlite");

  afterEach(() => {
    closeDb();
  });

  it("persists only allowlisted assessments and records a sync run", async () => {
    await seed(dbPath);
    const mixed: SourceExport = {
      source_system: "hexaco_business",
      exported_at: "2026-08-31T00:00:00.000Z",
      records: [...(hexacoOther as SourceExport).records, ...(hexacoOwner as SourceExport).records],
    };
    const result = await syncSource("hexaco_business", mixed, "fixture", dbPath);
    expect(result.recordsImported).toBe(1);
    expect(result.skippedUnmapped).toBe(1);

    const db = await openDb(dbPath);
    const assessments = rows<{ source_record_id: string; raw_payload: string }>(
      db,
      "SELECT source_record_id, raw_payload FROM assessments",
    );
    expect(assessments).toHaveLength(1);
    expect(assessments[0].source_record_id).toBe("hexaco_fixture_admin_001");
    expect(assessments[0].raw_payload).not.toContain("user_other_9999");

    const store = createSqliteStore(db, "hexaco_business");
    expect(store.mappings.some((mapping) => mapping.externalId === "user_other_9999")).toBe(false);
  });
});
