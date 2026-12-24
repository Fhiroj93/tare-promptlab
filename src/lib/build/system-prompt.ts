import { blocks } from "@/data/blocks";

/** Puts the filled blocks under headings. Facts go into tags, so that the model can tell them from rules. */
export function composePrompt(parts: Readonly<Record<string, string>>): string {
  return blocks
    .filter(({ id }) => parts[id]?.trim())
    .map(({ id, title }) => {
      const text = parts[id].trim();
      if (id === "role") return text;
      return id === "facts" ? `## ${title}\n<facts>\n${text}\n</facts>` : `## ${title}\n${text}`;
    })
    .join("\n\n");
}

/** Adds a suggestion on a line of its own, once. */
export function withLine(text: string, line: string): string {
  if (text.includes(line)) return text;
  return text.trim() ? `${text.trimEnd()}\n${line}` : line;
}
