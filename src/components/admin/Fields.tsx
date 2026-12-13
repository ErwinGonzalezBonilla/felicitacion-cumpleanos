"use client";

import { useId } from "react";

type BaseProps = {
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  maxLength?: number;
};

const inputClass =
  "block w-full rounded-xl border border-sand bg-cream px-4 text-base text-ink outline-none transition focus:border-rose-deep focus:bg-white focus:ring-2 focus:ring-rose/40";

export function TextInput({ label, hint, value, onChange, maxLength }: BaseProps) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block font-semibold">
        {label}
      </label>
      {hint ? <p className="text-sm text-cocoa">{hint}</p> : null}
      <input
        id={id}
        type="text"
        value={value}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputClass} min-h-12`}
      />
    </div>
  );
}

export function TextArea({ label, hint, value, onChange, maxLength, rows = 4, large = false }: BaseProps & { rows?: number; large?: boolean }) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block font-semibold">
        {label}
      </label>
      {hint ? <p className="text-sm text-cocoa">{hint}</p> : null}
      <textarea
        id={id}
        value={value}
        rows={rows}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputClass} py-3 leading-relaxed ${large ? "min-h-[40dvh] font-body text-[1.05rem]" : ""}`}
      />
      {maxLength ? (
        <p className="text-right text-xs text-cocoa/70 tabular-nums">
          {value.length} / {maxLength}
        </p>
      ) : null}
    </div>
  );
}
