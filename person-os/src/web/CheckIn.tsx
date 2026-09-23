import { useState } from "react";
import { CHECK_IN_DIMENSIONS } from "../domain/native";
import { Badge, Card, FieldLabel, PrimaryButton, TextArea } from "./ui";
import type { CheckInRow } from "./types";

const LABELS: Record<string, string> = {
  mood: "Mood",
  energy: "Energy",
  stress: "Stress",
  focus: "Focus",
  motivation: "Motivation",
  meaning: "Meaning",
  social_connectedness: "Social connectedness",
  confidence: "Confidence",
  fatigue: "Fatigue",
};

export function CheckInSection({
  checkIns,
  onCreate,
}: {
  checkIns: CheckInRow[];
  onCreate: (input: Record<string, unknown>) => Promise<void>;
}) {
  const [values, setValues] = useState<Record<string, number | "">>(
    Object.fromEntries(CHECK_IN_DIMENSIONS.map((key) => [key, ""])),
  );
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const payload: Record<string, unknown> = { note: note || undefined };
      for (const key of CHECK_IN_DIMENSIONS) {
        if (values[key] !== "") payload[key] = values[key];
      }
      await onCreate(payload);
      setValues(Object.fromEntries(CHECK_IN_DIMENSIONS.map((key) => [key, ""])));
      setNote("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <p className="mb-4 text-sm text-stone-600">
          Experienced self. Lightweight repeated measurement. Ratings are stored as given. There is no
          interpretation field.
        </p>
        <form onSubmit={submit} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            {CHECK_IN_DIMENSIONS.map((key) => (
              <div key={key}>
                <FieldLabel>
                  {LABELS[key]} <span className="normal-case text-stone-400">0–10</span>
                </FieldLabel>
                <input
                  type="number"
                  min={0}
                  max={10}
                  value={values[key]}
                  onChange={(event) =>
                    setValues((current) => ({
                      ...current,
                      [key]: event.target.value === "" ? "" : Number(event.target.value),
                    }))
                  }
                  className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm"
                />
              </div>
            ))}
          </div>
          <div>
            <FieldLabel>Anything important today?</FieldLabel>
            <TextArea rows={3} value={note} onChange={(event) => setNote(event.target.value)} />
          </div>
          <PrimaryButton type="submit" busy={busy}>
            Save check-in
          </PrimaryButton>
        </form>
      </Card>
      {checkIns.length === 0 ? (
        <p className="text-sm text-stone-500">No check-ins yet.</p>
      ) : (
        checkIns.slice(0, 7).map((item) => (
          <Card key={item.id}>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge>{item.epistemic_status}</Badge>
              <span className="font-mono text-[11px] text-stone-400">{item.checked_in_at.replace("T", " ").slice(0, 16)}</span>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {CHECK_IN_DIMENSIONS.map((key) => {
                const value = item[key as keyof CheckInRow];
                if (value == null) return null;
                return (
                  <span key={key}>
                    <span className="text-stone-500">{LABELS[key]}</span> {String(value)}
                  </span>
                );
              })}
            </div>
            {item.note && <p className="mt-2 whitespace-pre-wrap text-sm">{item.note}</p>}
          </Card>
        ))
      )}
    </div>
  );
}
