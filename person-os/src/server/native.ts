import { randomUUID } from "node:crypto";
import type { Database } from "sql.js";
import {
  CHECK_IN_DIMENSIONS,
  assertScale,
  isDocumentKind,
  isGoalEdgeKind,
  isGoalHorizon,
  isGoalStatus,
  nativeProvenance,
  type CheckInDimension,
  type DocumentKind,
  type GoalEdgeKind,
  type GoalHorizon,
  type GoalStatus,
} from "../domain/native.js";
import { persist, rows } from "./db.js";

const PERSON_ID = "person_n1";

function parseJson<T>(value: unknown): T {
  return JSON.parse(String(value)) as T;
}

export function listNative(instance: Database) {
  const documents = rows(instance, "SELECT * FROM documents WHERE person_id = ? ORDER BY recorded_at DESC", [PERSON_ID]).map(
    (row) => ({
      ...row,
      provenance: parseJson(row.provenance),
    }),
  ) as Array<Record<string, unknown> & { kind: string; provenance: unknown }>;
  const goals = rows(instance, "SELECT * FROM goals WHERE person_id = ? ORDER BY horizon, priority DESC, title", [PERSON_ID]).map(
    (row) => ({
      ...row,
      provenance: parseJson(row.provenance),
    }),
  );
  const goalEdges = rows(instance, "SELECT * FROM goal_edges WHERE person_id = ?", [PERSON_ID]);
  const goalLinks = rows(
    instance,
    `SELECT gl.* FROM goal_links gl JOIN goals g ON g.id = gl.goal_id WHERE g.person_id = ?`,
    [PERSON_ID],
  );
  const checkIns = rows(instance, "SELECT * FROM check_ins WHERE person_id = ? ORDER BY checked_in_at DESC", [PERSON_ID]).map(
    (row) => ({
      ...row,
      provenance: parseJson(row.provenance),
    }),
  ) as Array<Record<string, unknown> & { checked_in_at: string | null; provenance: unknown }>;

  return {
    documents,
    goals,
    goalEdges,
    goalLinks,
    checkIns,
    selfAspects: {
      declared: {
        meaning: "Stated goals and questionnaire results",
        goalCount: goals.length,
        assessmentBound: true,
      },
      narrated: {
        meaning: "The story the person tells, stored as raw text",
        documentCount: documents.length,
      },
      experienced: {
        meaning: "Momentary subjective states",
        checkInCount: checkIns.length,
        latestCheckInAt: checkIns[0]?.checked_in_at ?? null,
      },
      observed: {
        meaning: "Repeated behavioral patterns",
        available: false,
        reason: "No behavioral source is connected yet.",
      },
    },
  };
}

export function createDocument(
  instance: Database,
  input: { kind: string; title?: string; body: string; occurred_at?: string },
  dbPath?: string,
) {
  if (!isDocumentKind(input.kind)) throw new Error("Unknown document kind");
  const body = input.body.trim();
  if (!body) throw new Error("Document body is required and is stored as raw text");
  const now = new Date().toISOString();
  const id = randomUUID();
  instance.run(
    `INSERT INTO documents (id, person_id, kind, title, body, occurred_at, recorded_at, epistemic_status, provenance)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'self_report', ?)`,
    [
      id,
      PERSON_ID,
      input.kind as DocumentKind,
      input.title?.trim() || null,
      body,
      input.occurred_at || null,
      now,
      JSON.stringify(nativeProvenance(now)),
    ],
  );
  persist(instance, dbPath);
  return rows(instance, "SELECT * FROM documents WHERE id = ?", [id])[0];
}

export function createGoal(
  instance: Database,
  input: {
    title: string;
    description?: string;
    horizon: string;
    status?: string;
    priority?: number;
    progress?: number;
    deadline?: string;
    parent_goal_id?: string;
    value_code?: string;
  },
  dbPath?: string,
) {
  const title = input.title.trim();
  if (!title) throw new Error("Goal title is required");
  if (!isGoalHorizon(input.horizon)) throw new Error("Unknown goal horizon");
  const status = input.status ?? "active";
  if (!isGoalStatus(status)) throw new Error("Unknown goal status");
  if (input.priority != null && (input.priority < 1 || input.priority > 5)) {
    throw new Error("Priority must be 1–5");
  }
  if (input.progress != null && (input.progress < 0 || input.progress > 1)) {
    throw new Error("Progress must be 0–1");
  }

  const now = new Date().toISOString();
  const id = randomUUID();
  instance.run(
    `INSERT INTO goals (
      id, person_id, title, description, horizon, status, priority, progress, deadline,
      created_at, updated_at, epistemic_status, provenance
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'self_report', ?)`,
    [
      id,
      PERSON_ID,
      title,
      input.description?.trim() || null,
      input.horizon as GoalHorizon,
      status as GoalStatus,
      input.priority ?? null,
      input.progress ?? null,
      input.deadline || null,
      now,
      now,
      JSON.stringify(nativeProvenance(now)),
    ],
  );

  if (input.parent_goal_id) {
    createGoalEdge(instance, { from_goal_id: id, to_goal_id: input.parent_goal_id, kind: "parent" }, dbPath, false);
  }
  if (input.value_code) {
    instance.run("INSERT INTO goal_links (id, goal_id, target_kind, target_ref, created_at) VALUES (?, ?, 'value_code', ?, ?)", [
      randomUUID(),
      id,
      input.value_code,
      now,
    ]);
  }
  persist(instance, dbPath);
  return rows(instance, "SELECT * FROM goals WHERE id = ?", [id])[0];
}

export function updateGoal(
  instance: Database,
  id: string,
  patch: Partial<{
    title: string;
    description: string;
    horizon: string;
    status: string;
    priority: number | null;
    progress: number | null;
    deadline: string | null;
  }>,
  dbPath?: string,
) {
  const existing = rows(instance, "SELECT * FROM goals WHERE id = ? AND person_id = ?", [id, PERSON_ID])[0];
  if (!existing) throw new Error("Goal not found");
  if (patch.horizon && !isGoalHorizon(patch.horizon)) throw new Error("Unknown goal horizon");
  if (patch.status && !isGoalStatus(patch.status)) throw new Error("Unknown goal status");
  if (patch.priority != null && (patch.priority < 1 || patch.priority > 5)) throw new Error("Priority must be 1–5");
  if (patch.progress != null && (patch.progress < 0 || patch.progress > 1)) throw new Error("Progress must be 0–1");

  const next = {
    title: patch.title?.trim() ?? String(existing.title),
    description: patch.description === undefined ? existing.description : patch.description,
    horizon: patch.horizon ?? String(existing.horizon),
    status: patch.status ?? String(existing.status),
    priority: patch.priority === undefined ? existing.priority : patch.priority,
    progress: patch.progress === undefined ? existing.progress : patch.progress,
    deadline: patch.deadline === undefined ? existing.deadline : patch.deadline,
  };

  instance.run(
    `UPDATE goals SET title = ?, description = ?, horizon = ?, status = ?, priority = ?, progress = ?, deadline = ?, updated_at = ?
     WHERE id = ?`,
    [
      next.title,
      next.description == null ? null : String(next.description),
      next.horizon,
      next.status,
      next.priority == null ? null : Number(next.priority),
      next.progress == null ? null : Number(next.progress),
      next.deadline == null ? null : String(next.deadline),
      new Date().toISOString(),
      id,
    ],
  );
  persist(instance, dbPath);
  return rows(instance, "SELECT * FROM goals WHERE id = ?", [id])[0];
}

export function createGoalEdge(
  instance: Database,
  input: { from_goal_id: string; to_goal_id: string; kind: string },
  dbPath?: string,
  shouldPersist = true,
) {
  if (!isGoalEdgeKind(input.kind)) throw new Error("Unknown goal edge kind");
  if (input.from_goal_id === input.to_goal_id) throw new Error("A goal cannot relate to itself");

  const from = rows(instance, "SELECT id FROM goals WHERE id = ? AND person_id = ?", [input.from_goal_id, PERSON_ID])[0];
  const to = rows(instance, "SELECT id FROM goals WHERE id = ? AND person_id = ?", [input.to_goal_id, PERSON_ID])[0];
  if (!from || !to) throw new Error("Both goals must exist for this person");

  if (input.kind === "parent" || input.kind === "contributes") {
    assertNoCycle(instance, input.from_goal_id, input.to_goal_id);
  }

  const existing = rows(
    instance,
    "SELECT id FROM goal_edges WHERE from_goal_id = ? AND to_goal_id = ? AND kind = ?",
    [input.from_goal_id, input.to_goal_id, input.kind],
  );
  if (existing.length > 0) throw new Error("This goal relationship already exists");

  const id = randomUUID();
  instance.run(
    "INSERT INTO goal_edges (id, person_id, from_goal_id, to_goal_id, kind, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    [id, PERSON_ID, input.from_goal_id, input.to_goal_id, input.kind as GoalEdgeKind, new Date().toISOString()],
  );
  if (shouldPersist) persist(instance, dbPath);
  return rows(instance, "SELECT * FROM goal_edges WHERE id = ?", [id])[0];
}

function assertNoCycle(instance: Database, fromId: string, toId: string) {
  const edges = rows<{ from_goal_id: string; to_goal_id: string; kind: string }>(
    instance,
    "SELECT from_goal_id, to_goal_id, kind FROM goal_edges WHERE person_id = ? AND kind IN ('parent', 'contributes')",
    [PERSON_ID],
  );
  const adjacency = new Map<string, string[]>();
  for (const edge of edges) {
    const list = adjacency.get(edge.from_goal_id) ?? [];
    list.push(edge.to_goal_id);
    adjacency.set(edge.from_goal_id, list);
  }
  const start = adjacency.get(fromId) ?? [];
  start.push(toId);
  adjacency.set(fromId, start);

  const seen = new Set<string>();
  const stack = [toId];
  while (stack.length > 0) {
    const current = stack.pop()!;
    if (current === fromId) throw new Error("That relationship would create a cycle");
    if (seen.has(current)) continue;
    seen.add(current);
    for (const next of adjacency.get(current) ?? []) stack.push(next);
  }
}

export function createCheckIn(
  instance: Database,
  input: Partial<Record<CheckInDimension, number>> & { note?: string; checked_in_at?: string },
  dbPath?: string,
) {
  if ("interpretation" in input || "ai_inference" in input) {
    throw new Error("Interpretations are not accepted on check-ins");
  }

  const dimensions: Partial<Record<CheckInDimension, number>> = {};
  for (const key of CHECK_IN_DIMENSIONS) {
    const value = input[key];
    if (value != null) {
      assertScale(value, key);
      dimensions[key] = value;
    }
  }
  const note = input.note?.trim() || null;
  if (Object.keys(dimensions).length === 0 && !note) {
    throw new Error("A check-in needs at least one rating or a note");
  }

  const now = new Date().toISOString();
  const id = randomUUID();
  instance.run(
    `INSERT INTO check_ins (
      id, person_id, checked_in_at, recorded_at,
      mood, energy, stress, focus, motivation, meaning, social_connectedness, confidence, fatigue,
      note, epistemic_status, provenance
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'self_report', ?)`,
    [
      id,
      PERSON_ID,
      input.checked_in_at || now,
      now,
      dimensions.mood ?? null,
      dimensions.energy ?? null,
      dimensions.stress ?? null,
      dimensions.focus ?? null,
      dimensions.motivation ?? null,
      dimensions.meaning ?? null,
      dimensions.social_connectedness ?? null,
      dimensions.confidence ?? null,
      dimensions.fatigue ?? null,
      note,
      JSON.stringify(nativeProvenance(now)),
    ],
  );
  persist(instance, dbPath);
  return rows(instance, "SELECT * FROM check_ins WHERE id = ?", [id])[0];
}
