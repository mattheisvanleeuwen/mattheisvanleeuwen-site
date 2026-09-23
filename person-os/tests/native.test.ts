import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { closeDb, openDb, rows } from "../src/server/db.js";
import { createCheckIn, createDocument, createGoal, createGoalEdge, listNative } from "../src/server/native.js";
import { seed } from "../src/server/seed.js";

function tempDb() {
  return path.join(mkdtempSync(path.join(tmpdir(), "person-os-native-")), "test.sqlite");
}

describe("native Person OS data", () => {
  afterEach(() => {
    closeDb();
  });

  it("stores narrative as raw self-report and refuses empty bodies", async () => {
    const dbPath = tempDb();
    const db = await seed(dbPath);
    const doc = createDocument(
      db,
      { kind: "role", title: "Psychologist", body: "I teach and write about behaviour change." },
      dbPath,
    );
    expect(doc.epistemic_status).toBe("self_report");
    expect(doc.body).toBe("I teach and write about behaviour change.");
    expect(JSON.stringify(doc.provenance ?? JSON.parse(String(doc.provenance)))).not.toContain("ai_inference");
    expect(() => createDocument(db, { kind: "narrative", body: "   " }, dbPath)).toThrow(/raw text/);
  });

  it("builds a goal graph with parent, contributes, and conflict edges", async () => {
    const dbPath = tempDb();
    const db = await seed(dbPath);
    const life = createGoal(db, { title: "Live a examined life", horizon: "life" }, dbPath);
    const year = createGoal(
      db,
      { title: "Finish the book", horizon: "yearly", parent_goal_id: String(life.id), value_code: "SD" },
      dbPath,
    );
    const week = createGoal(db, { title: "Write 5 mornings", horizon: "weekly" }, dbPath);
    createGoalEdge(db, { from_goal_id: String(week.id), to_goal_id: String(year.id), kind: "contributes" }, dbPath);
    const family = createGoal(db, { title: "Protect evenings with family", horizon: "weekly" }, dbPath);
    createGoalEdge(db, { from_goal_id: String(week.id), to_goal_id: String(family.id), kind: "conflicts" }, dbPath);

    const native = listNative(db);
    expect(native.goals).toHaveLength(4);
    expect(native.goalEdges).toHaveLength(3);
    expect(native.goalLinks[0].target_ref).toBe("SD");
    expect(native.selfAspects.declared.goalCount).toBe(4);
  });

  it("rejects self-edges and hierarchical cycles", async () => {
    const dbPath = tempDb();
    const db = await seed(dbPath);
    const a = createGoal(db, { title: "A", horizon: "life" }, dbPath);
    const b = createGoal(db, { title: "B", horizon: "yearly", parent_goal_id: String(a.id) }, dbPath);
    expect(() =>
      createGoalEdge(db, { from_goal_id: String(a.id), to_goal_id: String(a.id), kind: "parent" }, dbPath),
    ).toThrow(/itself/);
    expect(() =>
      createGoalEdge(db, { from_goal_id: String(a.id), to_goal_id: String(b.id), kind: "parent" }, dbPath),
    ).toThrow(/cycle/);
  });

  it("keeps check-ins append-only self-reports and rejects interpretations", async () => {
    const dbPath = tempDb();
    const db = await seed(dbPath);
    createCheckIn(db, { mood: 7, energy: 6, note: "Walked before writing." }, dbPath);
    createCheckIn(db, { mood: 4, stress: 8 }, dbPath);
    const stored = rows(db, "SELECT * FROM check_ins ORDER BY recorded_at");
    expect(stored).toHaveLength(2);
    expect(stored.every((row) => row.epistemic_status === "self_report")).toBe(true);
    expect(() => createCheckIn(db, { mood: 5, interpretation: "You are burnt out" } as never, dbPath)).toThrow(
      /Interpretations/,
    );
    expect(() => createCheckIn(db, {}, dbPath)).toThrow(/at least one/);
  });

  it("does not treat native entries as fixture assessments", async () => {
    const dbPath = tempDb();
    const db = await seed(dbPath);
    createDocument(db, { kind: "identity", body: "Teacher." }, dbPath);
    const assessments = rows(db, "SELECT * FROM assessments");
    expect(assessments).toHaveLength(0);
    const native = listNative(await openDb(dbPath));
    expect(String(native.documents[0].kind)).toBe("identity");
    expect(native.selfAspects.observed.available).toBe(false);
  });
});
