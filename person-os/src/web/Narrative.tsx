import { useState } from "react";
import { DOCUMENT_KINDS } from "../domain/native";
import { Badge, Card, FieldLabel, PrimaryButton, SelectInput, TextArea, TextInput } from "./ui";
import type { DocumentRow } from "./types";

export function NarrativeSection({
  documents,
  onCreate,
}: {
  documents: DocumentRow[];
  onCreate: (input: { kind: string; title?: string; body: string; occurred_at?: string }) => Promise<void>;
}) {
  const [kind, setKind] = useState("narrative");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [occurred, setOccurred] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await onCreate({
        kind,
        title: title || undefined,
        body,
        occurred_at: occurred ? new Date(occurred).toISOString() : undefined,
      });
      setTitle("");
      setBody("");
      setOccurred("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <p className="mb-4 text-sm text-stone-600">
          Narrated self. Stored as raw text. Person OS does not rewrite or interpret this on save.
        </p>
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
          <div>
            <FieldLabel>Kind</FieldLabel>
            <SelectInput value={kind} onChange={(event) => setKind(event.target.value)}>
              {DOCUMENT_KINDS.map((item) => (
                <option key={item} value={item}>
                  {item.replaceAll("_", " ")}
                </option>
              ))}
            </SelectInput>
          </div>
          <div>
            <FieldLabel>Title</FieldLabel>
            <TextInput value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Optional" />
          </div>
          <div className="sm:col-span-2">
            <FieldLabel>Text</FieldLabel>
            <TextArea rows={4} value={body} onChange={(event) => setBody(event.target.value)} required />
          </div>
          <div>
            <FieldLabel>When it happened</FieldLabel>
            <TextInput type="date" value={occurred} onChange={(event) => setOccurred(event.target.value)} />
          </div>
          <div className="flex items-end">
            <PrimaryButton type="submit" busy={busy}>
              Add to narrative
            </PrimaryButton>
          </div>
        </form>
      </Card>
      {documents.length === 0 ? (
        <p className="text-sm text-stone-500">No narrative material yet.</p>
      ) : (
        documents.map((doc) => (
          <Card key={doc.id}>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge>{doc.kind.replaceAll("_", " ")}</Badge>
              <Badge>{doc.epistemic_status}</Badge>
              <span className="font-mono text-[11px] text-stone-400">{doc.recorded_at.slice(0, 10)}</span>
            </div>
            {doc.title && <h3 className="font-medium">{doc.title}</h3>}
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-stone-800">{doc.body}</p>
          </Card>
        ))
      )}
    </div>
  );
}
