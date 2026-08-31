import { useMemo, useState } from "react";
import { GOAL_HORIZONS, GOAL_STATUSES } from "../domain/native";
import { Badge, Card, FieldLabel, PrimaryButton, SelectInput, TextArea, TextInput } from "./ui";
import type { GoalEdge, GoalLink, GoalRow } from "./types";

const HORIZON_MAX = {
  life: 5,
  yearly: 4,
  quarterly: 4,
  monthly: 3,
  weekly: 2,
  daily: 1,
} as const;

export function GoalsSection({
  goals,
  edges,
  links,
  onCreate,
  onEdge,
  onUpdate,
}: {
  goals: GoalRow[];
  edges: GoalEdge[];
  links: GoalLink[];
  onCreate: (input: Record<string, unknown>) => Promise<void>;
  onEdge: (input: { from_goal_id: string; to_goal_id: string; kind: string }) => Promise<void>;
  onUpdate: (id: string, patch: Record<string, unknown>) => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [horizon, setHorizon] = useState("yearly");
  const [parentId, setParentId] = useState("");
  const [description, setDescription] = useState("");
  const [valueCode, setValueCode] = useState("");
  const [fromId, setFromId] = useState("");
  const [toId, setToId] = useState("");
  const [edgeKind, setEdgeKind] = useState("contributes");
  const [busy, setBusy] = useState(false);

  const byId = useMemo(() => Object.fromEntries(goals.map((goal) => [goal.id, goal])), [goals]);
  const grouped = GOAL_HORIZONS.map((key) => ({
    key,
    items: goals.filter((goal) => goal.horizon === key),
  }));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await onCreate({
        title,
        horizon,
        description: description || undefined,
        parent_goal_id: parentId || undefined,
        value_code: valueCode || undefined,
        status: "active",
      });
      setTitle("");
      setDescription("");
      setValueCode("");
    } finally {
      setBusy(false);
    }
  }

  async function relate(event: React.FormEvent) {
    event.preventDefault();
    if (!fromId || !toId) return;
    setBusy(true);
    try {
      await onEdge({ from_goal_id: fromId, to_goal_id: toId, kind: edgeKind });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <p className="mb-4 text-sm text-stone-600">
          Declared self. A goal graph, not a task list. Parent, contributes, and conflicts are first-class.
          Disagreement with narrative or check-ins is left unresolved.
        </p>
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FieldLabel>Goal</FieldLabel>
            <TextInput value={title} onChange={(event) => setTitle(event.target.value)} required placeholder="What is being pursued?" />
          </div>
          <div>
            <FieldLabel>Horizon</FieldLabel>
            <SelectInput value={horizon} onChange={(event) => setHorizon(event.target.value)}>
              {GOAL_HORIZONS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </SelectInput>
          </div>
          <div>
            <FieldLabel>Parent goal</FieldLabel>
            <SelectInput value={parentId} onChange={(event) => setParentId(event.target.value)}>
              <option value="">None</option>
              {goals.map((goal) => (
                <option key={goal.id} value={goal.id}>
                  {goal.title}
                </option>
              ))}
            </SelectInput>
          </div>
          <div className="sm:col-span-2">
            <FieldLabel>Note</FieldLabel>
            <TextArea rows={2} value={description} onChange={(event) => setDescription(event.target.value)} />
          </div>
          <div>
            <FieldLabel>Linked Schwartz code</FieldLabel>
            <TextInput value={valueCode} onChange={(event) => setValueCode(event.target.value)} placeholder="SD, BE, UN…" />
          </div>
          <div className="flex items-end">
            <PrimaryButton type="submit" busy={busy}>
              Add goal
            </PrimaryButton>
          </div>
        </form>
      </Card>

      {goals.length > 0 && (
        <Card>
          <form onSubmit={relate} className="grid gap-3 sm:grid-cols-4">
            <div>
              <FieldLabel>From</FieldLabel>
              <SelectInput value={fromId} onChange={(event) => setFromId(event.target.value)}>
                <option value="">Select</option>
                {goals.map((goal) => (
                  <option key={goal.id} value={goal.id}>
                    {goal.title}
                  </option>
                ))}
              </SelectInput>
            </div>
            <div>
              <FieldLabel>Relation</FieldLabel>
              <SelectInput value={edgeKind} onChange={(event) => setEdgeKind(event.target.value)}>
                <option value="parent">parent of / child → parent</option>
                <option value="contributes">contributes to</option>
                <option value="conflicts">conflicts with</option>
              </SelectInput>
            </div>
            <div>
              <FieldLabel>To</FieldLabel>
              <SelectInput value={toId} onChange={(event) => setToId(event.target.value)}>
                <option value="">Select</option>
                {goals.map((goal) => (
                  <option key={goal.id} value={goal.id}>
                    {goal.title}
                  </option>
                ))}
              </SelectInput>
            </div>
            <div className="flex items-end">
              <PrimaryButton type="submit" busy={busy}>
                Add relation
              </PrimaryButton>
            </div>
          </form>
        </Card>
      )}

      {grouped.map(
        (group) =>
          group.items.length > 0 && (
            <div key={group.key}>
              <h3 className="mb-2 text-xs uppercase tracking-wide text-stone-500">{group.key}</h3>
              <div className="space-y-3">
                {group.items.map((goal) => {
                  const parents = edges
                    .filter((edge) => edge.from_goal_id === goal.id && edge.kind === "parent")
                    .map((edge) => byId[edge.to_goal_id]?.title ?? edge.to_goal_id);
                  const contributes = edges
                    .filter((edge) => edge.from_goal_id === goal.id && edge.kind === "contributes")
                    .map((edge) => byId[edge.to_goal_id]?.title ?? edge.to_goal_id);
                  const conflicts = edges
                    .filter((edge) => edge.from_goal_id === goal.id && edge.kind === "conflicts")
                    .map((edge) => byId[edge.to_goal_id]?.title ?? edge.to_goal_id);
                  const valueLinks = links.filter((link) => link.goal_id === goal.id).map((link) => link.target_ref);
                  return (
                    <Card key={goal.id}>
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="mb-1 flex flex-wrap gap-2">
                            <Badge>{goal.status}</Badge>
                            <Badge>self-report</Badge>
                            {valueLinks.map((code) => (
                              <Badge key={code}>value {code}</Badge>
                            ))}
                          </div>
                          <h4 className="font-medium">{goal.title}</h4>
                          {goal.description && <p className="mt-1 text-sm text-stone-600">{goal.description}</p>}
                          <p className="mt-2 text-xs text-stone-500">
                            {parents.length > 0 && <span>parent: {parents.join(", ")} · </span>}
                            {contributes.length > 0 && <span>contributes to: {contributes.join(", ")} · </span>}
                            {conflicts.length > 0 && <span>conflicts with: {conflicts.join(", ")}</span>}
                          </p>
                        </div>
                        <select
                          value={goal.status}
                          onChange={(event) => onUpdate(goal.id, { status: event.target.value })}
                          className="rounded-md border border-stone-300 bg-white px-2 py-1 text-sm"
                        >
                          {GOAL_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="mt-3">
                        <div className="mb-1 flex justify-between text-xs text-stone-500">
                          <span>progress</span>
                          <span>{Math.round((goal.progress ?? 0) * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={HORIZON_MAX[goal.horizon as keyof typeof HORIZON_MAX] ? 100 : 100}
                          value={Math.round((goal.progress ?? 0) * 100)}
                          onChange={(event) => onUpdate(goal.id, { progress: Number(event.target.value) / 100 })}
                          className="w-full"
                        />
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          ),
      )}
    </div>
  );
}
