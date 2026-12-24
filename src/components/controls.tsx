"use client";

import { useId, useState } from "react";
import { makers, models, type Maker } from "@/data/models";
import { copyText } from "@/lib/browser";
import { whole } from "@/lib/prices";

/** One list of all models, sorted by maker. */
export function ModelPick({ label, value, onChange }: { label: string; value: string; onChange: (id: string) => void }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
        {(Object.keys(makers) as Maker[]).map((maker) => (
          <optgroup key={maker} label={makers[maker]}>
            {models
              .filter((model) => model.maker === maker)
              .map((model) => (
                <option key={model.id} value={model.id}>
                  {model.name}
                </option>
              ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
}

interface AmountProps {
  label: string;
  value: number;
  max: number;
  onChange: (value: number) => void;
}

const digits = (text: string) => text.replace(/\D/g, "");

/** A whole number that can be typed with or without commas. Empty counts as nothing, not as an error. */
export function Amount({ label, value, max, onChange }: AmountProps) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        value={draft ?? whole(value)}
        onFocus={(event) => event.target.select()}
        onChange={(event) => {
          const next = Math.min(max, Number(digits(event.target.value).slice(0, 12)));
          setDraft(digits(event.target.value) ? whole(next) : "");
          onChange(next);
        }}
        onBlur={() => setDraft(null)}
      />
    </div>
  );
}

/** Copies a text and says so on the button itself. */
export function Copy({ text, children = "Copy", isMain = false }: { text: string; children?: string; isMain?: boolean }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  async function copy() {
    setState((await copyText(text)) ? "done" : "failed");
    setTimeout(() => setState("idle"), 1800);
  }
  return (
    <button type="button" className={isMain ? "plate is-main" : "plate"} onClick={() => void copy()} disabled={!text}>
      <span aria-live="polite">{state === "done" ? "Copied" : state === "failed" ? "Select it and copy" : children}</span>
    </button>
  );
}
