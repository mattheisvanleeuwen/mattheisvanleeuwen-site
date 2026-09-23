import express from "express";
import cors from "cors";
import { loadProfile, openDb } from "./db.js";
import { createCheckIn, createDocument, createGoal, createGoalEdge, updateGoal } from "./native.js";
import { seed } from "./seed.js";
import { readFixture, syncSource } from "./sync.js";
import type { SourceExport } from "../domain/types.js";

const PORT = Number(process.env.PERSON_OS_PORT ?? 8787);

async function main() {
  await seed();
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      product: "Person OS",
      phase: 2,
      productionSourcesTouched: false,
    });
  });

  app.get("/api/profile", async (_req, res) => {
    const db = await openDb();
    res.json(loadProfile(db));
  });

  app.post("/api/sync/:slug", async (req, res) => {
    try {
      const slug = req.params.slug;
      const body = req.body as { export?: SourceExport; useFixture?: boolean };
      const sourceExport = body.export ?? (body.useFixture !== false ? readFixture(slug) : undefined);
      if (!sourceExport) {
        res.status(400).json({ error: "Provide an export or useFixture: true" });
        return;
      }
      if (sourceExport.source_system !== slug) {
        res.status(400).json({ error: "Export source_system does not match route" });
        return;
      }
      const epistemic = body.export && body.useFixture === false ? "self_report" : "fixture";
      const result = await syncSource(slug, sourceExport, epistemic);
      res.json(result);
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : "Sync failed" });
    }
  });

  app.post("/api/documents", async (req, res) => {
    try {
      const db = await openDb();
      res.status(201).json(createDocument(db, req.body));
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : "Document failed" });
    }
  });

  app.post("/api/goals", async (req, res) => {
    try {
      const db = await openDb();
      res.status(201).json(createGoal(db, req.body));
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : "Goal failed" });
    }
  });

  app.patch("/api/goals/:id", async (req, res) => {
    try {
      const db = await openDb();
      res.json(updateGoal(db, req.params.id, req.body));
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : "Goal update failed" });
    }
  });

  app.post("/api/goals/edges", async (req, res) => {
    try {
      const db = await openDb();
      res.status(201).json(createGoalEdge(db, req.body));
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : "Goal edge failed" });
    }
  });

  app.post("/api/check-ins", async (req, res) => {
    try {
      const db = await openDb();
      res.status(201).json(createCheckIn(db, req.body));
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : "Check-in failed" });
    }
  });

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Person OS API on http://127.0.0.1:${PORT}`);
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
