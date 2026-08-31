import type { MappedScore, ScoreLevel } from "./types.js";

export const CONNECTOR_VERSION = "0.1.0";

export interface InstrumentField {
  code: string;
  name: string;
  level: ScoreLevel;
  aliases: string[];
  scaleMin?: number;
  scaleMax?: number;
  units: string;
}

const aliasKey = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9]/g, "");

function field(
  code: string,
  name: string,
  level: ScoreLevel,
  aliases: string[],
  scaleMin = 1,
  scaleMax = 5,
  units = "likert_1_5",
): InstrumentField {
  return { code, name, level, aliases, scaleMin, scaleMax, units };
}

export const HEXACO_FIELDS: InstrumentField[] = [
  field("H", "Honesty-Humility", "domain", ["h", "honesty_humility", "honestyhumility", "honesty_humility_score", "integrity"]),
  field("E", "Emotionality", "domain", ["e", "emotionality", "emotionality_score", "neuroticism"]),
  field("X", "Extraversion", "domain", ["x", "extraversion", "extraversion_score", "eXtraversion"]),
  field("A", "Agreeableness", "domain", ["a", "agreeableness", "agreeableness_score"]),
  field("C", "Conscientiousness", "domain", ["c", "conscientiousness", "conscientiousness_score"]),
  field("O", "Openness to Experience", "domain", ["o", "openness", "openness_to_experience", "openness_score"]),
  field("H-Sinc", "Sincerity", "facet", ["sincerity", "h_sinc", "hsinc"]),
  field("H-Fair", "Fairness", "facet", ["fairness", "h_fair", "hfair"]),
  field("H-Gree", "Greed Avoidance", "facet", ["greed_avoidance", "greedavoidance", "h_gree", "hgree"]),
  field("H-Mode", "Modesty", "facet", ["modesty", "h_mode", "hmode"]),
  field("E-Fear", "Fearfulness", "facet", ["fearfulness", "e_fear", "efear"]),
  field("E-Anxi", "Anxiety", "facet", ["anxiety", "e_anxi", "eanxi"]),
  field("E-Depe", "Dependence", "facet", ["dependence", "e_depe", "edepe"]),
  field("E-Sent", "Sentimentality", "facet", ["sentimentality", "e_sent", "esent"]),
  field("X-Este", "Social Self-Esteem", "facet", ["social_self_esteem", "socialselfesteem", "x_este", "xeste"]),
  field("X-Bold", "Social Boldness", "facet", ["social_boldness", "socialboldness", "x_bold", "xbold"]),
  field("X-Soci", "Sociability", "facet", ["sociability", "x_soci", "xsoci"]),
  field("X-Live", "Liveliness", "facet", ["liveliness", "x_live", "xlive"]),
  field("A-Forg", "Forgiveness", "facet", ["forgiveness", "a_forg", "aforg"]),
  field("A-Gent", "Gentleness", "facet", ["gentleness", "a_gent", "agent"]),
  field("A-Flex", "Flexibility", "facet", ["flexibility", "a_flex", "aflex"]),
  field("A-Pati", "Patience", "facet", ["patience", "a_pati", "apati"]),
  field("C-Orga", "Organization", "facet", ["organization", "organisation", "c_orga", "corga"]),
  field("C-Dili", "Diligence", "facet", ["diligence", "c_dili", "cdili"]),
  field("C-Perf", "Perfectionism", "facet", ["perfectionism", "c_perf", "cperf"]),
  field("C-Prud", "Prudence", "facet", ["prudence", "c_prud", "cprud"]),
  field("O-Aest", "Aesthetic Appreciation", "facet", ["aesthetic_appreciation", "aestheticappreciation", "o_aest", "oaest"]),
  field("O-Inqu", "Inquisitiveness", "facet", ["inquisitiveness", "o_inqu", "oinqu"]),
  field("O-Crea", "Creativity", "facet", ["creativity", "o_crea", "ocrea"]),
  field("O-Unco", "Unconventionality", "facet", ["unconventionality", "o_unco", "ounco"]),
  field("INT-Altr", "Altruism", "facet", ["altruism", "int_altr", "interstitial_altruism"]),
];

export const SCHWARTZ_FIELDS: InstrumentField[] = [
  field("SD", "Self-Direction", "value", ["self_direction", "selfdirection"], 1, 6, "importance"),
  field("ST", "Stimulation", "value", ["stimulation"], 1, 6, "importance"),
  field("HE", "Hedonism", "value", ["hedonism"], 1, 6, "importance"),
  field("AC", "Achievement", "value", ["achievement"], 1, 6, "importance"),
  field("PO", "Power", "value", ["power"], 1, 6, "importance"),
  field("SE", "Security", "value", ["security"], 1, 6, "importance"),
  field("CO", "Conformity", "value", ["conformity"], 1, 6, "importance"),
  field("TR", "Tradition", "value", ["tradition"], 1, 6, "importance"),
  field("BE", "Benevolence", "value", ["benevolence"], 1, 6, "importance"),
  field("UN", "Universalism", "value", ["universalism"], 1, 6, "importance"),
  field("SDT", "Self-Direction–Thought", "value", ["self_direction_thought", "sdt"], 1, 6, "importance"),
  field("SDA", "Self-Direction–Action", "value", ["self_direction_action", "sda"], 1, 6, "importance"),
  field("POD", "Power–Dominance", "value", ["power_dominance", "pod"], 1, 6, "importance"),
  field("POR", "Power–Resources", "value", ["power_resources", "por"], 1, 6, "importance"),
  field("FAC", "Face", "value", ["face"], 1, 6, "importance"),
  field("SEP", "Security–Personal", "value", ["security_personal", "sep"], 1, 6, "importance"),
  field("SES", "Security–Societal", "value", ["security_societal", "ses"], 1, 6, "importance"),
  field("COR", "Conformity–Rules", "value", ["conformity_rules", "cor"], 1, 6, "importance"),
  field("COI", "Conformity–Interpersonal", "value", ["conformity_interpersonal", "coi"], 1, 6, "importance"),
  field("HU", "Humility", "value", ["humility", "hu"], 1, 6, "importance"),
  field("BED", "Benevolence–Dependability", "value", ["benevolence_dependability", "bed"], 1, 6, "importance"),
  field("BEC", "Benevolence–Caring", "value", ["benevolence_caring", "bec"], 1, 6, "importance"),
  field("UNN", "Universalism–Nature", "value", ["universalism_nature", "unn"], 1, 6, "importance"),
  field("UNC", "Universalism–Concern", "value", ["universalism_concern", "unc"], 1, 6, "importance"),
  field("UNT", "Universalism–Tolerance", "value", ["universalism_tolerance", "unt"], 1, 6, "importance"),
];

function indexFields(fields: InstrumentField[]) {
  const byAlias = new Map<string, InstrumentField>();
  for (const item of fields) {
    byAlias.set(aliasKey(item.code), item);
    for (const alias of item.aliases) {
      byAlias.set(aliasKey(alias), item);
    }
  }
  return byAlias;
}

const HEXACO_INDEX = indexFields(HEXACO_FIELDS);
const SCHWARTZ_INDEX = indexFields(SCHWARTZ_FIELDS);

export function normalizeScore(raw: number, fieldDef: InstrumentField): number | null {
  if (fieldDef.scaleMin == null || fieldDef.scaleMax == null) return null;
  if (fieldDef.scaleMax === fieldDef.scaleMin) return null;
  return (raw - fieldDef.scaleMin) / (fieldDef.scaleMax - fieldDef.scaleMin);
}

export function mapInstrumentScores(
  scores: Array<{ source_field: string; raw_value: number; code?: string }>,
  catalog: InstrumentField[],
): { mapped: MappedScore[]; unknownFields: string[] } {
  const index = catalog === HEXACO_FIELDS ? HEXACO_INDEX : SCHWARTZ_INDEX;
  const mapped: MappedScore[] = [];
  const unknownFields: string[] = [];

  for (const score of scores) {
    const key = aliasKey(score.code ?? score.source_field);
    const fieldDef = index.get(key);
    if (!fieldDef) {
      unknownFields.push(score.source_field);
      continue;
    }
    mapped.push({
      level: fieldDef.level,
      code: fieldDef.code,
      name: fieldDef.name,
      raw_value: score.raw_value,
      normalized_value: normalizeScore(score.raw_value, fieldDef),
      units: fieldDef.units,
      source_field: score.source_field,
    });
  }

  return { mapped, unknownFields };
}
