/** Turns a list of fields into a prompt, a JSON Schema and an example, and checks an answer against them. */

export const KINDS = {
  text: "text",
  integer: "whole number",
  number: "number",
  boolean: "yes or no",
  choice: "one of",
  list: "list of texts",
} as const;
export type FieldKind = keyof typeof KINDS;

export interface Field {
  id: number;
  name: string;
  kind: FieldKind;
  meaning: string;
  /** Only for "one of". */
  choices: string[];
  /** May be null when the text does not say it. */
  canBeEmpty: boolean;
}

export interface Form {
  task: string;
  isList: boolean;
  fields: Field[];
}

/** Names that work in every programming language: small letters, digits and underscores. */
export const cleanName = (name: string) =>
  name
    .trim()
    .replace(/([a-z\d])([A-Z])/g, "$1_$2")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "_")
    .replace(/^_+|_+$/g, "");

export function usable({ fields }: Form): Field[] {
  const seen = new Set<string>();
  return fields
    .map((field) => ({ ...field, name: cleanName(field.name) }))
    .filter(({ name }) => {
      if (!name || seen.has(name)) return false;
      seen.add(name);
      return true;
    });
}

const inWords = ({ kind, choices, canBeEmpty }: Field) => {
  const what = kind === "choice" ? `one of ${choices.map((choice) => JSON.stringify(choice)).join(", ")}` : KINDS[kind];
  return canBeEmpty ? `${what}, or null` : what;
};

function exampleOf({ kind, name, choices }: Field): unknown {
  if (kind === "integer") return 3;
  if (kind === "number") return 12.5;
  if (kind === "boolean") return true;
  if (kind === "choice") return choices[0] ?? "";
  if (kind === "list") return [`first ${name.replaceAll("_", " ")}`, "second"];
  return /(?:^|_)(?:date|day)(?:_|$)/.test(name) ? "2027-03-14" : `${name.replaceAll("_", " ")} as text`;
}

export function exampleFor(form: Form): unknown {
  const one = Object.fromEntries(usable(form).map((field) => [field.name, exampleOf(field)]));
  return form.isList ? [one] : one;
}

export function schemaFor(form: Form): object {
  const fields = usable(form);
  const type = ({ kind }: Field) => (kind === "text" || kind === "choice" ? "string" : kind === "list" ? "array" : kind);
  const one = {
    type: "object",
    properties: Object.fromEntries(
      fields.map((field) => [
        field.name,
        {
          type: field.canBeEmpty ? [type(field), "null"] : type(field),
          ...(field.meaning.trim() ? { description: field.meaning.trim() } : {}),
          ...(field.kind === "choice" ? { enum: [...field.choices, ...(field.canBeEmpty ? [null] : [])] } : {}),
          ...(field.kind === "list" ? { items: { type: "string" } } : {}),
        },
      ]),
    ),
    required: fields.map((field) => field.name),
    additionalProperties: false,
  };
  // Structured output modes want an object at the top, so a list gets a name.
  return form.isList ? { type: "object", properties: { items: { type: "array", items: one } }, required: ["items"], additionalProperties: false } : one;
}

export function promptFor(form: Form): string {
  const fields = usable(form);
  const hasEmpty = fields.some((field) => field.canBeEmpty);
  const example = form.isList ? { items: exampleFor(form) } : exampleFor(form);
  return [
    form.task.trim() || "[What should the model do?]",
    `Answer with one JSON object and nothing else: no code fence, no words before or after it.${form.isList ? ' It has one field, "items", with a list. Every entry of the list has these fields:' : " It has these fields:"}`,
    fields.map((field) => `- "${field.name}" (${inWords(field)})${field.meaning.trim() ? `: ${field.meaning.trim()}` : ""}`).join("\n"),
    ["Rules", "- Use exactly these names, in this order.", ...(hasEmpty ? ["- When the text does not say it, use null. Never guess."] : []), ...(form.isList ? ["- When there is nothing to list, answer {\"items\": []}."] : [])].join("\n"),
    `This is only the form. The values are made up:\n${JSON.stringify(example, null, 2)}`,
    "<text>\n[paste the text here]\n</text>",
  ].join("\n\n");
}

/** Finds the JSON in an answer, also inside a code fence, and says what does not match. */
export function checkAnswer(form: Form, answer: string): { problems: string[]; isClean: boolean } {
  const text = answer.trim();
  let value: unknown;
  let isClean = true;
  try {
    value = JSON.parse(text);
  } catch (error) {
    const start = text.search(/[[{]/);
    const end = Math.max(text.lastIndexOf("}"), text.lastIndexOf("]"));
    if (start < 0 || end < start) return { problems: ["There is no JSON in this text."], isClean: false };
    try {
      value = JSON.parse(text.slice(start, end + 1));
      isClean = false;
    } catch {
      return { problems: [`This is not valid JSON. The browser says: ${error instanceof Error ? error.message : "unreadable"}`], isClean: false };
    }
  }
  const problems = isClean ? [] : ["There are words or a code fence around the JSON. Programs that read it will stumble."];
  const fields = usable(form);
  const check = (entry: unknown, place: string) => {
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) return void problems.push(`${place} should be an object with fields.`);
    const row = entry as Record<string, unknown>;
    for (const { name, kind, choices, canBeEmpty } of fields) {
      const where = `${place === "The answer" ? "" : `${place}: `}“${name}”`;
      if (!(name in row)) problems.push(`${where} is missing.`);
      else if (row[name] === null) {
        if (!canBeEmpty) problems.push(`${where} is null, but it must have a value.`);
      } else if (kind === "choice" ? !choices.includes(row[name] as string) : !fits(row[name], kind)) {
        problems.push(`${where} should be ${kind === "choice" ? `one of ${choices.join(", ")}` : `a ${KINDS[kind]}`}, not ${JSON.stringify(row[name])?.slice(0, 40)}.`);
      }
    }
    for (const name of Object.keys(row)) if (!fields.some((field) => field.name === name)) problems.push(`${place === "The answer" ? "" : `${place}: `}“${name.slice(0, 40)}” is not in your list of fields.`);
  };
  if (form.isList) {
    const items = Array.isArray(value) ? value : (value as { items?: unknown } | null)?.items;
    if (!Array.isArray(items)) problems.push("There should be a list called “items”.");
    else items.slice(0, 200).forEach((entry, i) => check(entry, `Entry ${i + 1}`));
  } else check(value, "The answer");
  return { problems: problems.slice(0, 12), isClean };
}

function fits(value: unknown, kind: FieldKind): boolean {
  if (kind === "text") return typeof value === "string";
  if (kind === "integer") return Number.isInteger(value);
  if (kind === "number") return typeof value === "number";
  if (kind === "boolean") return typeof value === "boolean";
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}
