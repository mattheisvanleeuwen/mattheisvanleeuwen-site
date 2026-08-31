# Person OS ontology

## Epistemic status

Every persisted fact has one of:

| Status | Meaning |
| --- | --- |
| `raw_source` | Uninterpreted payload from a source system |
| `normalized_observation` | Same datum after unit/baseline transform |
| `self_report` | The person said this (questionnaires, check-ins) |
| `ai_inference` | Model-generated interpretation |
| `hypothesis` | Testable claim, not a finding |
| `recommendation` | Proposed action |
| `fixture` | Pipeline demonstration data, not a real measurement |

A HEXACO domain score is `self_report` (or `fixture`). It is not an observation of behavior.

## Assessment instruments

### HEXACO-PI-R

Domains: `H` `E` `X` `A` `C` `O`  
Facets:

- H: `H-Sinc` `H-Fair` `H-Gree` `H-Mode`
- E: `E-Fear` `E-Anxi` `E-Depe` `E-Sent`
- X: `X-Este` `X-Bold` `X-Soci` `X-Live`
- A: `A-Forg` `A-Gent` `A-Flex` `A-Pati`
- C: `C-Orga` `C-Dili` `C-Perf` `C-Prud`
- O: `O-Aest` `O-Inqu` `O-Crea` `O-Unco`

Optional interstitial: `INT-Altr`

Typical raw range: 1–5. Person OS stores the source number as `raw_value` and a 0–1 min-max as `normalized_value` when the scale is known. Historical administrations are append-only.

### Schwartz values

**Original 10:** `SD` `ST` `HE` `AC` `PO` `SE` `CO` `TR` `BE` `UN`

**Refined 19 (PVQ-RR):**  
`SDT` `SDA` `ST` `HE` `AC` `POD` `POR` `FAC` `SEP` `SES` `TR` `COR` `COI` `HU` `BED` `BEC` `UNN` `UNC` `UNT`

The connector records whichever set the export actually contains. It does not invent 19 values from 10.

## Provenance object

```json
{
  "source_system": "hexaco_business",
  "source_record_id": "…",
  "source_user_id": "…",
  "source_field": "honesty_humility_score",
  "imported_at": "ISO-8601",
  "connector": "HexacoConnector",
  "connector_version": "0.1.0",
  "mapping_id": "…"
}
```

## Identity

`persons.id` is the only person key inside Person OS.  
`(source_systems.id, external_identities.external_id)` is the only legal join to a source.
