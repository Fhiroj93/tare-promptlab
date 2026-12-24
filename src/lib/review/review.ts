import { anyLanguage, GENERAL_RULES } from "./any-language";
import { english, ENGLISH_RULES } from "./english";
import { readPrompt, type Prompt } from "./read";
import { GROUPS, type Group, type Note } from "./types";
import { AUDIENCE, FORMAT, MEASURE } from "./words";

export interface Review {
  notes: Note[];
  /** Null when we cannot judge the wording: an empty prompt, or a language other than English. */
  score: number | null;
  /** Points kept in each group. */
  kept: Record<Group, number>;
  /** What is already right, in a few words each. */
  strengths: string[];
}

export const RULES = GENERAL_RULES + ENGLISH_RULES;
const groups = Object.keys(GROUPS) as Group[];

/** Only the first part of a very long text is checked. The rest is pasted material, and typing must stay fast. */
const LONGEST = 60_000;

function strengthsOf(prompt: Prompt): string[] {
  const { own, text, tasks, marked, isQuestion, isSystem } = prompt;
  const list: [boolean, string][] = [
    [tasks.length === 1 || isQuestion, "a clear request"],
    [isSystem, "a role"],
    [MEASURE.test(own) || FORMAT.test(own), "the shape of the answer"],
    [AUDIENCE.test(own), "who it is for"],
    [/\bfor (?:example|instance)\b|\bexamples?\b[^\n.]{0,20}[:\n]|\be\.g\./i.test(own), "an example"],
    [marked.some((span) => /^[<`]|^\"\"\"/.test(span.text)), "a border around pasted text"],
    [/\bif\b[^.\n]*\b(?:not|missing|unsure|don't know|do not know)\b/i.test(text), "what to do when something is missing"],
  ];
  return list.filter(([isThere]) => isThere).map(([, says]) => says);
}

export function review(text: string): Review {
  const kept = Object.fromEntries(groups.map((group) => [group, GROUPS[group].most])) as Record<Group, number>;
  if (!text.trim()) return { notes: [], score: null, kept, strengths: [] };
  const prompt = readPrompt(text.length > LONGEST ? text.slice(0, LONGEST) : text);
  const notes = [...anyLanguage(prompt.text), ...(prompt.isEnglish ? english(prompt) : [])].sort((a, b) => Number(b.points > 0) - Number(a.points > 0) || a.start - b.start || b.points - a.points);
  for (const { group, points } of notes) kept[group] = Math.max(0, kept[group] - points);
  const score = prompt.isEnglish ? groups.reduce((sum, group) => sum + kept[group], 0) : null;
  return { notes, score, kept, strengths: prompt.isEnglish ? strengthsOf(prompt) : [] };
}
