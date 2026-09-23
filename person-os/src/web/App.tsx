import { useEffect, useMemo, useState } from "react";
import { CheckInSection } from "./CheckIn";
import { GoalsSection } from "./Goals";
import { NarrativeSection } from "./Narrative";
import type { CheckInRow, DocumentRow, GoalEdge, GoalLink, GoalRow, SelfAspects } from "./types";
import { Badge, Card, SectionTitle } from "./ui";

type Score = {
  code: string;
  name: string;
  level: string;
  raw_value: number;
  normalized_value: number | null;
  source_field: string;
  epistemic_status: string;
};

type Assessment = {
  id: string;
  instrument: string;
  instrument_version: string | null;
  administered_at: string;
  imported_at: string;
  source_record_id: string;
  source_slug: string;
  source_name: string;
  epistemic_status: string;
  provenance: Record<string, unknown>;
  scores: Score[];
};

type Source = {
  slug: string;
  name: string;
  kind: string;
  connection_status: string;
  notes: string;
};

type Identity = {
  source_slug: string;
  source_name: string;
  external_id: string;
  mapping_method: string;
  mapping_status: string;
};

type SyncRun = {
  started_at: string;
  status: string;
  records_seen: number;
  records_imported: number;
  records_skipped: number;
  skipped_unmapped: number;
  notes: string | null;
  error: string | null;
};

type Profile = {
  person: { id: string; display_name: string; notes: string; created_at: string } | null;
  sources: Source[];
  identities: Identity[];
  assessments: Assessment[];
  syncRuns: SyncRun[];
  documents: DocumentRow[];
  goals: GoalRow[];
  goalEdges: GoalEdge[];
  goalLinks: GoalLink[];
  checkIns: CheckInRow[];
  selfAspects: SelfAspects;
};

const PLACEHOLDER_SLUGS = [
  "oura",
  "activitywatch",
  "android_usage",
  "gmail",
  "google_calendar",
  "information_diet",
  "work_activity",
  "decisions",
  "experiments",
];

function statusLabel(status: string) {
  switch (status) {
    case "connected_fixture":
      return "Fixture connected";
    case "connected_live":
      return "Source connected";
    case "connector_ready":
      return "Connector ready";
    default:
      return "Not connected";
  }
}

function Bar({ value, max = 5 }: { value: number; max?: number }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="h-1.5 w-full rounded-full bg-stone-200">
      <div className="h-1.5 rounded-full bg-stone-800" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function App() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function refresh() {
    const response = await fetch("/api/profile");
    if (!response.ok) throw new Error("Profile API failed");
    setProfile(await response.json());
  }

  useEffect(() => {
    refresh().catch((err: Error) => setError(err.message));
  }, []);

  async function postJson(url: string, body: unknown, method = "POST") {
    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error ?? "Request failed");
    await refresh();
    return payload;
  }

  async function sync(slug: string) {
    setBusy(slug);
    setError(null);
    try {
      const response = await fetch(`/api/sync/${slug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ useFixture: true }),
      });
      const body = await response.json();
      if (!response.ok || body.status === "failed") {
        throw new Error(body.error ?? "Sync failed");
      }
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sync failed");
    } finally {
      setBusy(null);
    }
  }

  const hexaco = useMemo(
    () => profile?.assessments.find((item) => item.source_slug === "hexaco_business"),
    [profile],
  );
  const schwartz = useMemo(
    () => profile?.assessments.find((item) => item.source_slug === "schwartz_business"),
    [profile],
  );

  if (!profile) {
    return <main className="mx-auto max-w-4xl px-6 py-16 text-stone-500">Loading Person OS…</main>;
  }

  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <p className="mb-2 font-mono text-xs uppercase tracking-[0.2em] text-stone-500">Person OS · Phase 2</p>
      <h1 className="font-serif text-4xl leading-tight text-stone-950">Person model</h1>
      <p className="mt-3 max-w-2xl text-stone-600">
        One shared person model. Declared goals, narrated identity, experienced states, and imported
        assessments stay distinct. Disagreement is information, not an error to resolve.
      </p>

      <div className="mt-6 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
        Scores below are <strong>fixtures</strong> used to verify connectors. They are not your real
        HEXACO or Schwartz results. Production assessment systems were not queried or modified.
      </div>

      {error && (
        <div className="mt-4 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
          {error}
        </div>
      )}

      <section className="mt-10">
        <SectionTitle>Identity</SectionTitle>
        <Card>
          <dl className="grid gap-3 sm:grid-cols-2">
            <Fact label="Person OS id" value={profile.person?.id ?? "—"} mono />
            <Fact label="Display name" value={profile.person?.display_name ?? "—"} />
            <Fact label="Created" value={profile.person?.created_at ?? "—"} mono />
            <Fact label="Mapping rule" value="Manual external_id only. Email is never a join key." />
          </dl>
          <ul className="mt-4 space-y-2 text-sm">
            {profile.identities.map((identity) => (
              <li key={`${identity.source_slug}-${identity.external_id}`} className="flex flex-wrap gap-x-3 gap-y-1">
                <span className="font-medium">{identity.source_name}</span>
                <span className="font-mono text-xs text-stone-500">{identity.external_id}</span>
                <span className="text-stone-500">{identity.mapping_status}</span>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <section className="mt-10">
        <SectionTitle>Self aspects</SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2">
          <Card>
            <Badge>Declared</Badge>
            <p className="mt-2 text-sm">{profile.selfAspects.declared.meaning}</p>
            <p className="mt-1 font-mono text-xs text-stone-500">{profile.selfAspects.declared.goalCount} goals</p>
          </Card>
          <Card>
            <Badge>Narrated</Badge>
            <p className="mt-2 text-sm">{profile.selfAspects.narrated.meaning}</p>
            <p className="mt-1 font-mono text-xs text-stone-500">{profile.selfAspects.narrated.documentCount} documents</p>
          </Card>
          <Card>
            <Badge>Experienced</Badge>
            <p className="mt-2 text-sm">{profile.selfAspects.experienced.meaning}</p>
            <p className="mt-1 font-mono text-xs text-stone-500">{profile.selfAspects.experienced.checkInCount} check-ins</p>
          </Card>
          <Card>
            <Badge>Observed</Badge>
            <p className="mt-2 text-sm">{profile.selfAspects.observed.meaning}</p>
            <p className="mt-1 font-mono text-xs text-stone-500">{profile.selfAspects.observed.reason}</p>
          </Card>
        </div>
      </section>

      <section className="mt-10">
        <SectionTitle>Narrative / roles</SectionTitle>
        <NarrativeSection
          documents={profile.documents}
          onCreate={async (input) => {
            setError(null);
            try {
              await postJson("/api/documents", input);
            } catch (err) {
              setError(err instanceof Error ? err.message : "Document failed");
              throw err;
            }
          }}
        />
      </section>

      <section className="mt-10">
        <SectionTitle>Goals</SectionTitle>
        <GoalsSection
          goals={profile.goals}
          edges={profile.goalEdges}
          links={profile.goalLinks}
          onCreate={async (input) => {
            setError(null);
            try {
              await postJson("/api/goals", input);
            } catch (err) {
              setError(err instanceof Error ? err.message : "Goal failed");
              throw err;
            }
          }}
          onEdge={async (input) => {
            setError(null);
            try {
              await postJson("/api/goals/edges", input);
            } catch (err) {
              setError(err instanceof Error ? err.message : "Relation failed");
              throw err;
            }
          }}
          onUpdate={async (id, patch) => {
            setError(null);
            try {
              await postJson(`/api/goals/${id}`, patch, "PATCH");
            } catch (err) {
              setError(err instanceof Error ? err.message : "Goal update failed");
            }
          }}
        />
      </section>

      <section className="mt-10">
        <SectionTitle>Current state</SectionTitle>
        <CheckInSection
          checkIns={profile.checkIns}
          onCreate={async (input) => {
            setError(null);
            try {
              await postJson("/api/check-ins", input);
            } catch (err) {
              setError(err instanceof Error ? err.message : "Check-in failed");
              throw err;
            }
          }}
        />
      </section>

      <section className="mt-10">
        <SectionTitle>Personality · HEXACO</SectionTitle>
        <SourceCard
          connected={Boolean(hexaco)}
          status={hexaco ? hexaco.epistemic_status : "connector_ready"}
          onSync={() => sync("hexaco_business")}
          busy={busy === "hexaco_business"}
        />
        {hexaco ? <AssessmentBlock assessment={hexaco} scaleMax={5} domainFirst /> : null}
      </section>

      <section className="mt-10">
        <SectionTitle>Values · Schwartz</SectionTitle>
        <SourceCard
          connected={Boolean(schwartz)}
          status={schwartz ? schwartz.epistemic_status : "connector_ready"}
          onSync={() => sync("schwartz_business")}
          busy={busy === "schwartz_business"}
        />
        {schwartz ? <AssessmentBlock assessment={schwartz} scaleMax={6} /> : null}
      </section>

      <section className="mt-10">
        <SectionTitle>Later sources</SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2">
          {profile.sources
            .filter((source) => PLACEHOLDER_SLUGS.includes(source.slug))
            .map((source) => (
              <Card key={source.slug}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-medium">{source.name}</h3>
                    <p className="mt-1 text-sm text-stone-500">{source.notes}</p>
                  </div>
                  <Badge>{statusLabel(source.connection_status)}</Badge>
                </div>
              </Card>
            ))}
        </div>
      </section>

      <section className="mt-10">
        <SectionTitle>Ask Person OS</SectionTitle>
        <Card>
          <p className="text-stone-500">
            Future query interface. Phase 1 does not call a model and does not dump the database into a
            prompt.
          </p>
        </Card>
      </section>

      <section className="mt-10">
        <SectionTitle>Sync audit</SectionTitle>
        <Card>
          {profile.syncRuns.length === 0 ? (
            <p className="text-stone-500">No sync runs yet.</p>
          ) : (
            <ul className="space-y-3 text-sm">
              {profile.syncRuns.map((run) => (
                <li key={run.started_at} className="border-b border-stone-200 pb-3 last:border-0">
                  <div className="font-mono text-xs text-stone-500">{run.started_at}</div>
                  <div>
                    {run.status}: seen {run.records_seen}, imported {run.records_imported}, skipped{" "}
                    {run.records_skipped} (unmapped {run.skipped_unmapped})
                  </div>
                  <div className="text-stone-500">{run.error ?? run.notes}</div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>
    </main>
  );
}

function AssessmentBlock({
  assessment,
  scaleMax,
  domainFirst,
}: {
  assessment: Assessment;
  scaleMax: number;
  domainFirst?: boolean;
}) {
  const primary = assessment.scores.filter((score) =>
    domainFirst ? score.level === "domain" : score.level === "value",
  );
  const facets = assessment.scores.filter((score) => score.level === "facet");

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-center gap-3 text-sm text-stone-500">
        <Badge>{assessment.epistemic_status}</Badge>
        <span>{assessment.instrument}</span>
        <span className="font-mono text-xs">{assessment.source_record_id}</span>
        <span>administered {assessment.administered_at.slice(0, 10)}</span>
      </div>
      <div className="space-y-3">
        {primary.map((score) => (
          <ScoreRow key={score.code} score={score} max={scaleMax} />
        ))}
      </div>
      {facets.length > 0 && (
        <details className="mt-6">
          <summary className="cursor-pointer text-sm text-stone-600">Facets and source fields</summary>
          <div className="mt-3 space-y-3">
            {facets.map((score) => (
              <ScoreRow key={score.code} score={score} max={scaleMax} showField />
            ))}
          </div>
        </details>
      )}
      <p className="mt-4 font-mono text-[11px] leading-relaxed text-stone-400">
        provenance: {JSON.stringify(assessment.provenance)}
      </p>
    </Card>
  );
}

function ScoreRow({ score, max, showField }: { score: Score; max: number; showField?: boolean }) {
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
        <span>
          <span className="font-mono text-xs text-stone-500">{score.code}</span> {score.name}
          {showField && <span className="ml-2 font-mono text-[11px] text-stone-400">{score.source_field}</span>}
        </span>
        <span className="font-mono text-xs">{score.raw_value.toFixed(2)}</span>
      </div>
      <Bar value={score.raw_value} max={max} />
    </div>
  );
}

function SourceCard({
  connected,
  status,
  onSync,
  busy,
}: {
  connected: boolean;
  status: string;
  onSync: () => void;
  busy: boolean;
}) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
      <Badge>{connected ? statusLabel(status === "fixture" ? "connected_fixture" : status) : "Connector ready"}</Badge>
      <button
        type="button"
        onClick={onSync}
        disabled={busy}
        className="rounded-md border border-stone-400 bg-white px-3 py-1.5 text-sm hover:bg-stone-50 disabled:opacity-50"
      >
        {busy ? "Syncing…" : "Sync fixture export"}
      </button>
    </div>
  );
}

function Fact({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-stone-500">{label}</dt>
      <dd className={mono ? "font-mono text-sm" : "text-sm"}>{value}</dd>
    </div>
  );
}
