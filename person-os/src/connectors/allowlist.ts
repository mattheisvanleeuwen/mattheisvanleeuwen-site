import type { ExportRecord, IdentityMapping } from "../domain/types.js";

export function allowlistedRecord(
  record: ExportRecord,
  mappings: IdentityMapping[],
  sourceSlug: string,
): IdentityMapping | null {
  return (
    mappings.find(
      (mapping) =>
        mapping.sourceSlug === sourceSlug &&
        mapping.mappingStatus === "active" &&
        mapping.externalId === record.source_user_id,
    ) ?? null
  );
}

export function assertNoEmailJoin(record: ExportRecord, mappings: IdentityMapping[]): void {
  if (!record.source_user_email) return;
  const emailHit = mappings.find(
    (mapping) =>
      mapping.mappingStatus === "active" &&
      mapping.externalId.toLowerCase() === record.source_user_email?.toLowerCase(),
  );
  if (emailHit && emailHit.externalId !== record.source_user_id) {
    throw new Error("Email must not be used as an implicit source identity");
  }
}
