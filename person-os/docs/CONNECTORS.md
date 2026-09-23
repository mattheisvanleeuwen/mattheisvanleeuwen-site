# Connector contracts

## Export envelope

```json
{
  "source_system": "hexaco_business",
  "exported_at": "2026-08-31T00:00:00.000Z",
  "records": [
    {
      "source_record_id": "assessment_123",
      "source_user_id": "user_8319",
      "source_user_email": "optional-hint-only",
      "administered_at": "2024-03-01T10:00:00.000Z",
      "instrument": "HEXACO-PI-R",
      "instrument_version": "100",
      "scores": [
        { "source_field": "honesty_humility_score", "raw_value": 3.4 }
      ],
      "raw": {}
    }
  ]
}
```

`source_user_email` is stored on the mapping only if the mapping already exists. It is never used to create a mapping.

## Allowlist

A record is importable iff there is an `external_identities` row with:

- `source_system_id` matching the export
- `external_id` equal to `source_user_id`
- `mapping_status = active`

Otherwise the record is skipped and its `raw` object is dropped.

## Idempotency

Unique key: `(source_system_id, source_record_id)`.  
A second sync of the same record is a no-op. A new administration must have a new `source_record_id`.

## HEXACO field map

See `src/domain/instruments.ts`. Common aliases (`honesty_humility`, `H`, `sincerity`, …) collapse to canonical codes. Unknown fields are ignored and listed on the sync run.

## Schwartz field map

Same pattern for 10-value and 19-value aliases.

## Placeholders (not implemented)

`oura` `activitywatch` `android_usage` `gmail` `google_calendar` `information_diet` `work_activity` `decisions` `experiments`
