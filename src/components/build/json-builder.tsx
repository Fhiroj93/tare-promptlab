"use client";

import { useId, useMemo, useRef, useState } from "react";
import { Copy } from "@/components/controls";
import { checkAnswer, exampleFor, KINDS, promptFor, schemaFor, usable, type Field, type FieldKind, type Form } from "@/lib/build/json-prompt";
import { useOnScale } from "@/lib/shop/order";
import { BuildTabs } from "./build-tabs";
import { Finished } from "./finished";

const start: Form = {
  task: "Read the notice and pull out the facts about the event.",
  isList: false,
  fields: [
    { id: 1, name: "title", kind: "text", meaning: "name of the event, as written", choices: [], canBeEmpty: false },
    { id: 2, name: "date", kind: "text", meaning: "as YYYY-MM-DD", choices: [], canBeEmpty: true },
    { id: 3, name: "kind", kind: "choice", meaning: "what sort of event it is", choices: ["talk", "concert", "market", "other"], canBeEmpty: false },
    { id: 4, name: "price", kind: "number", meaning: "in rupees, 0 when it is free", choices: [], canBeEmpty: true },
  ],
};

function FieldRow({ field, onChange, onRemove }: { field: Field; onChange: (next: Field) => void; onRemove: () => void }) {
  const id = useId();
  // The text stays as typed, also with a comma at the end.
  const [choices, setChoices] = useState(field.choices.join(", "));
  return (
    <li className="json-field">
      <div className="field">
        <label htmlFor={`${id}-name`}>Name</label>
        <input id={`${id}-name`} value={field.name} onChange={(event) => onChange({ ...field, name: event.target.value })} spellCheck={false} autoComplete="off" />
      </div>
      <div className="field">
        <label htmlFor={`${id}-kind`}>Kind</label>
        <select id={`${id}-kind`} value={field.kind} onChange={(event) => onChange({ ...field, kind: event.target.value as FieldKind })}>
          {Object.entries(KINDS).map(([kind, label]) => (
            <option key={kind} value={kind}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <div className="field json-wide">
        <label htmlFor={`${id}-meaning`}>What it means</label>
        <input id={`${id}-meaning`} value={field.meaning} onChange={(event) => onChange({ ...field, meaning: event.target.value })} autoComplete="off" />
      </div>
      {field.kind === "choice" && (
        <div className="field json-wide">
          <label htmlFor={`${id}-choices`}>Allowed values, with commas</label>
          <input
            id={`${id}-choices`}
            value={choices}
            onChange={(event) => {
              setChoices(event.target.value);
              const list = event.target.value.split(",").map((choice) => choice.trim());
              onChange({ ...field, choices: [...new Set(list.filter(Boolean))] });
            }}
            autoComplete="off"
          />
        </div>
      )}
      <div className="json-last">
        <label className="tick">
          <input type="checkbox" checked={field.canBeEmpty} onChange={(event) => onChange({ ...field, canBeEmpty: event.target.checked })} />
          Can be missing in the text
        </label>
        <button type="button" className="text-button" onClick={onRemove}>
          Remove<span className="sr-only"> {field.name || "this field"}</span>
        </button>
      </div>
    </li>
  );
}

function Checker({ form }: { form: Form }) {
  const id = useId();
  const [answer, setAnswer] = useState("");
  const found = useMemo(() => (answer.trim() ? checkAnswer(form, answer) : null), [form, answer]);
  return (
    <div className="json-check">
      <h2>Check an answer</h2>
      <label htmlFor={id}>Paste what the model sent back</label>
      <textarea id={id} rows={5} value={answer} onChange={(event) => setAnswer(event.target.value)} spellCheck={false} />
      <div role="status">
        {found &&
          (found.problems.length ? (
            <ul>
              {found.problems.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          ) : (
            <p>Everything matches. Every field is there and has the right kind.</p>
          ))}
      </div>
    </div>
  );
}

/** Asks for the fields and writes the prompt, the schema and an example. */
export function JsonBuilder() {
  const id = useId();
  const [form, setForm] = useState(start);
  const next = useRef(start.fields.length + 1);
  const text = promptFor(form);
  const schema = useMemo(() => JSON.stringify(schemaFor(form), null, 2), [form]);
  const example = useMemo(() => JSON.stringify(form.isList ? { items: exampleFor(form) } : exampleFor(form), null, 2), [form]);
  const left = form.fields.length - usable(form).length;
  useOnScale(text);
  const setField = (field: Field) => setForm((now) => ({ ...now, fields: now.fields.map((item) => (item.id === field.id ? field : item)) }));
  return (
    <main className="build">
      <div className="page-head">
        <h1>Ask for JSON, get JSON.</h1>
        <p>List the fields your program needs. You get a prompt that asks for exactly these, and a JSON Schema for models with structured output.</p>
        <BuildTabs open="json" />
      </div>
      <div className="build-blocks">
        <div className="field">
          <label htmlFor={`${id}-task`}>What should the model do with the text?</label>
          <textarea id={`${id}-task`} rows={2} value={form.task} onChange={(event) => setForm({ ...form, task: event.target.value })} />
        </div>
        <label className="tick">
          <input type="checkbox" checked={form.isList} onChange={(event) => setForm({ ...form, isList: event.target.checked })} />
          One text can hold several of these
        </label>
        <ol>
          {form.fields.map((field) => (
            <FieldRow key={field.id} field={field} onChange={setField} onRemove={() => setForm({ ...form, fields: form.fields.filter((item) => item.id !== field.id) })} />
          ))}
        </ol>
        {left > 0 && <p>{left === 1 ? "One field is" : `${left} fields are`} left out, because the name is empty or used twice.</p>}
        <button type="button" className="plate" onClick={() => setForm({ ...form, fields: [...form.fields, { id: next.current++, name: "", kind: "text", meaning: "", choices: [], canBeEmpty: false }] })}>
          Add a field
        </button>
        <Checker form={form} />
      </div>
      <Finished title="Your JSON prompt" text={text} name="JSON prompt">
        <details>
          <summary>JSON Schema for structured output</summary>
          <pre tabIndex={0}>{schema}</pre>
          <Copy text={schema}>Copy the schema</Copy>
        </details>
        <details>
          <summary>Example answer</summary>
          <pre tabIndex={0}>{example}</pre>
          <Copy text={example}>Copy the example</Copy>
        </details>
      </Finished>
    </main>
  );
}
