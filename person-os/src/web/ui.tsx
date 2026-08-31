import type { ReactNode } from "react";

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="mb-3 font-serif text-2xl text-stone-950">{children}</h2>;
}

export function Card({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border border-stone-200 bg-white/80 p-5 shadow-sm">{children}</div>;
}

export function Badge({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex rounded-full bg-stone-100 px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wide text-stone-700">
      {children}
    </span>
  );
}

export function FieldLabel({ children }: { children: ReactNode }) {
  return <label className="mb-1 block text-xs uppercase tracking-wide text-stone-500">{children}</label>;
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm ${props.className ?? ""}`}
    />
  );
}

export function SelectInput(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={`w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm ${props.className ?? ""}`}
    />
  );
}

export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={`w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm ${props.className ?? ""}`}
    />
  );
}

export function PrimaryButton({
  children,
  busy,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { busy?: boolean }) {
  return (
    <button
      {...props}
      disabled={props.disabled || busy}
      className="rounded-md border border-stone-400 bg-white px-3 py-1.5 text-sm hover:bg-stone-50 disabled:opacity-50"
    >
      {busy ? "Saving…" : children}
    </button>
  );
}
