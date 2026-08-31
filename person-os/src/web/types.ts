export type DocumentRow = {
  id: string;
  kind: string;
  title: string | null;
  body: string;
  occurred_at: string | null;
  recorded_at: string;
  epistemic_status: string;
};

export type GoalRow = {
  id: string;
  title: string;
  description: string | null;
  horizon: string;
  status: string;
  priority: number | null;
  progress: number | null;
  deadline: string | null;
};

export type GoalEdge = {
  id: string;
  from_goal_id: string;
  to_goal_id: string;
  kind: string;
};

export type GoalLink = {
  goal_id: string;
  target_kind: string;
  target_ref: string;
};

export type CheckInRow = {
  id: string;
  checked_in_at: string;
  mood: number | null;
  energy: number | null;
  stress: number | null;
  focus: number | null;
  motivation: number | null;
  meaning: number | null;
  social_connectedness: number | null;
  confidence: number | null;
  fatigue: number | null;
  note: string | null;
  epistemic_status: string;
};

export type SelfAspects = {
  declared: { meaning: string; goalCount: number };
  narrated: { meaning: string; documentCount: number };
  experienced: { meaning: string; checkInCount: number; latestCheckInAt: string | null };
  observed: { meaning: string; available: boolean; reason: string };
};
