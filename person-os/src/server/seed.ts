import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { closeDb, openDb, persist, rows } from "./db.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const identity = JSON.parse(
  fs.readFileSync(path.resolve(here, "../../config/identity.json"), "utf8"),
) as {
  person: { id: string; display_name: string; notes: string };
  source_systems: Array<{
    id: string;
    slug: string;
    name: string;
    kind: string;
    authority: string;
    connection_status: string;
    notes: string;
  }>;
  mappings: Array<{
    id: string;
    person_id: string;
    source_system_id: string;
    external_id: string;
    external_email: string | null;
    mapping_method: string;
    mapping_status: string;
    confidence: number | null;
    created_by: string;
  }>;
};

export async function seed(filePath?: string) {
  const db = await openDb(filePath);
  const now = new Date().toISOString();

  if (rows(db, "SELECT id FROM persons WHERE id = ?", [identity.person.id]).length === 0) {
    db.run("INSERT INTO persons (id, display_name, created_at, notes) VALUES (?, ?, ?, ?)", [
      identity.person.id,
      identity.person.display_name,
      now,
      identity.person.notes,
    ]);
  }

  for (const source of identity.source_systems) {
    if (rows(db, "SELECT id FROM source_systems WHERE id = ?", [source.id]).length === 0) {
      db.run(
        `INSERT INTO source_systems (id, slug, name, kind, authority, connection_status, notes, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          source.id,
          source.slug,
          source.name,
          source.kind,
          source.authority,
          source.connection_status,
          source.notes,
          now,
        ],
      );
    }
  }

  for (const mapping of identity.mappings) {
    if (rows(db, "SELECT id FROM external_identities WHERE id = ?", [mapping.id]).length === 0) {
      db.run(
        `INSERT INTO external_identities (
          id, person_id, source_system_id, external_id, external_email, mapping_method,
          mapping_status, confidence, created_at, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          mapping.id,
          mapping.person_id,
          mapping.source_system_id,
          mapping.external_id,
          mapping.external_email,
          mapping.mapping_method,
          mapping.mapping_status,
          mapping.confidence,
          now,
          mapping.created_by,
        ],
      );
    }
  }

  persist(db, filePath);
  return db;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await seed();
  closeDb();
  console.log("Seeded Person OS identity, source registry, and mappings.");
}
