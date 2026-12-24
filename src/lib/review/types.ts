/** The five weights of the score. Together they are 100. */
export const GROUPS = {
  goal: { name: "Goal", most: 30, says: "one clear request" },
  material: { name: "Material", most: 20, says: "what the model needs to know" },
  shape: { name: "Shape", most: 20, says: "how the answer should look" },
  wording: { name: "Wording", most: 20, says: "words with one meaning" },
  safety: { name: "Safety", most: 10, says: "nothing hidden, nothing secret" },
} as const;

export type Group = keyof typeof GROUPS;

/** Replaces a part of the text. The same start and end puts something in. */
export interface Edit {
  start: number;
  end: number;
  text: string;
}

export interface Fix {
  label: string;
  /** Empty when the visitor has to write something: then the place is selected for them. */
  edits: Edit[];
}

export interface Note {
  id: string;
  group: Group;
  /** The place in the text. */
  start: number;
  end: number;
  title: string;
  /** One sentence. */
  why: string;
  /** Points it takes away. 0 for things that only cost tokens. */
  points: number;
  fixes: Fix[];
}

/** Applies all edits of one fix and tells which part of the new text the visitor should look at. */
export function applyFix(text: string, fix: Fix): { text: string; start: number; end: number } {
  const edits = [...fix.edits].sort((a, b) => a.start - b.start);
  let result = "";
  let at = 0;
  let touched = { start: 0, end: 0 };
  for (const edit of edits) {
    result += text.slice(at, edit.start);
    touched = { start: result.length, end: result.length + edit.text.length };
    result += edit.text;
    at = edit.end;
  }
  result += text.slice(at);
  // A blank such as [number] is selected, so that the visitor can type over it at once.
  const blank = /\[[^\]\n]{2,80}\]/.exec(result.slice(touched.start, touched.end));
  if (blank) touched = { start: touched.start + blank.index, end: touched.start + blank.index + blank[0].length };
  return { text: result, ...touched };
}
