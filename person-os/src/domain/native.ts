export const DOCUMENT_KINDS = [
  "narrative",
  "autobiographical",
  "life_event",
  "self_defining_memory",
  "identity",
  "role",
  "possible_self",
  "turning_point",
  "relationship",
  "belief",
  "reflection",
] as const;

export type DocumentKind = (typeof DOCUMENT_KINDS)[number];

export const GOAL_HORIZONS = ["life", "yearly", "quarterly", "monthly", "weekly", "daily"] as const;
export type GoalHorizon = (typeof GOAL_HORIZONS)[number];

export const GOAL_STATUSES = ["drafted", "active", "paused", "completed", "abandoned"] as const;
export type GoalStatus = (typeof GOAL_STATUSES)[number];

export const GOAL_EDGE_KINDS = ["parent", "contributes", "conflicts"] as const;
export type GoalEdgeKind = (typeof GOAL_EDGE_KINDS)[number];

export const CHECK_IN_DIMENSIONS = [
  "mood",
  "energy",
  "stress",
  "focus",
  "motivation",
  "meaning",
  "social_connectedness",
  "confidence",
  "fatigue",
] as const;

export type CheckInDimension = (typeof CHECK_IN_DIMENSIONS)[number];

export interface NativeProvenance {
  source_system: "person_os_native";
  recorded_at: string;
  writer: "owner";
  method: "direct_entry";
}

export function nativeProvenance(recordedAt: string): NativeProvenance {
  return {
    source_system: "person_os_native",
    recorded_at: recordedAt,
    writer: "owner",
    method: "direct_entry",
  };
}

export function isDocumentKind(value: string): value is DocumentKind {
  return (DOCUMENT_KINDS as readonly string[]).includes(value);
}

export function isGoalHorizon(value: string): value is GoalHorizon {
  return (GOAL_HORIZONS as readonly string[]).includes(value);
}

export function isGoalStatus(value: string): value is GoalStatus {
  return (GOAL_STATUSES as readonly string[]).includes(value);
}

export function isGoalEdgeKind(value: string): value is GoalEdgeKind {
  return (GOAL_EDGE_KINDS as readonly string[]).includes(value);
}

export function assertScale(value: number | null | undefined, label: string) {
  if (value == null) return;
  if (!Number.isInteger(value) || value < 0 || value > 10) {
    throw new Error(`${label} must be an integer from 0 to 10`);
  }
}
