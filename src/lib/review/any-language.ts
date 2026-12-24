import type { Note } from "./types";

/** Rules that need no grammar: hidden signs, secrets, long codes and wasted space. They work in every language. */

const INVISIBLE = /[\u00ad\u200b-\u200d\u2060\u202a-\u202e\u2066-\u2069\ufeff]|[\u{e0000}-\u{e007f}]/gu;
/** Joiners belong into emoji, and into Indian, Arabic and Persian writing. */
const NEEDS_JOINER = /[\p{Extended_Pictographic}\ufe0f\p{Script=Arabic}\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Gurmukhi}\p{Script=Gujarati}\p{Script=Oriya}\p{Script=Tamil}\p{Script=Telugu}\p{Script=Kannada}\p{Script=Malayalam}\p{Script=Sinhala}\u{1f3fb}-\u{1f3ff}]/u;

function hidden(text: string): Note[] {
  const found: number[] = [];
  let hasTags = false;
  for (const match of text.matchAll(INVISIBLE)) {
    const code = match[0].codePointAt(0) as number;
    const before = [...text.slice(Math.max(0, match.index - 2), match.index)].at(-1) ?? "";
    if ((code === 0x200c || code === 0x200d) && NEEDS_JOINER.test(before)) continue;
    // Flags of regions such as Scotland are written with tag characters after a black flag.
    if (code >= 0xe0000 && /\u{1f3f4}[\u{e0000}-\u{e007f}]*$/u.test(text.slice(Math.max(0, match.index - 16), match.index))) continue;
    if (code >= 0xe0000) hasTags = true;
    found.push(match.index);
  }
  if (!found.length) return [];
  const size = (at: number) => ((text.codePointAt(at) as number) > 0xffff ? 2 : 1);
  return [
    {
      id: `hidden-${found[0]}`,
      group: "safety",
      start: Math.max(0, found[0] - 1),
      end: Math.min(text.length, found[0] + size(found[0]) + 1),
      title: `${found.length} invisible ${found.length === 1 ? "character" : "characters"}`,
      why: hasTags ? "You cannot see them, but the model reads them, and this sort can spell out hidden orders." : "You cannot see them, but the model reads them and you pay for them.",
      points: hasTags ? 10 : 4,
      fixes: [{ label: "Remove them", edits: found.map((start) => ({ start, end: start + size(start), text: "" })) }],
    },
  ];
}

const SECRETS: [RegExp, string][] = [
  [/\bsk-[A-Za-z0-9_-]{20,}/g, "An API key"],
  [/\bAIza[0-9A-Za-z_-]{30,}/g, "A Google API key"],
  [/\b(?:ghp|gho|ghs|github_pat)_[A-Za-z0-9_]{20,}/g, "A GitHub token"],
  [/\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g, "An AWS key"],
  [/\bxox[abprs]-[A-Za-z0-9-]{10,}/g, "A Slack token"],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g, "A private key"],
  [/\b(?:password|passwd|pwd|passcode)\s*(?:is|=|:)\s*(?!\[)[^\s,.;]{4,}/gi, "A password"],
];

/** The check digit that every payment card has. */
function isCard(digits: string): boolean {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let digit = Number(digits[digits.length - 1 - i]);
    if (i % 2) digit = digit > 4 ? digit * 2 - 9 : digit * 2;
    sum += digit;
  }
  return sum % 10 === 0 && !/^(\d)\1+$/.test(digits);
}

function secrets(text: string): Note[] {
  const notes: Note[] = [];
  const add = (start: number, end: number, what: string) => {
    if (notes.some((note) => start < note.end && end > note.start)) return;
    notes.push({
      id: `secret-${start}`,
      group: "safety",
      start,
      end,
      title: `${what} stands in the prompt`,
      why: "Whoever runs the model receives it too, and it can end up in logs.",
      points: 10,
      fixes: [{ label: "Take it out", edits: [{ start, end, text: "[secret removed]" }] }],
    });
  };
  for (const [pattern, what] of SECRETS) for (const match of text.matchAll(pattern)) add(match.index, match.index + match[0].length, what);
  for (const match of text.matchAll(/\b(?:\d[ -]?){12,18}\d\b/g)) if (isCard(match[0].replace(/\D/g, ""))) add(match.index, match.index + match[0].length, "A card number");
  return notes.slice(0, 5);
}

function longCodes(text: string): Note[] {
  for (const match of text.matchAll(/[A-Za-z0-9+/=_-]{72,}/g)) {
    const code = match[0];
    if (!/\d/.test(code) || !/[A-Z]/.test(code) || !/[a-z]/.test(code)) continue;
    return [
      {
        id: `code-${match.index}`,
        group: "wording",
        start: match.index,
        end: match.index + code.length,
        title: "A long code weighs a lot",
        why: "Random signs break into very many tokens, and a model cannot read what is packed inside.",
        points: 0,
        fixes: [{ label: "Leave it out", edits: [{ start: match.index, end: match.index + code.length, text: "[code left out]" }] }],
      },
    ];
  }
  return [];
}

function emptySpace(text: string): Note[] {
  const edits = [
    ...[...text.matchAll(/(\S) {3,}(?=\S)/g)].map((match) => ({ start: match.index + 1, end: match.index + match[0].length, text: " " })),
    ...[...text.matchAll(/(?<![ \t])[ \t]+(?=\n)/g)].map((match) => ({ start: match.index, end: match.index + match[0].length, text: "" })),
    ...[...text.matchAll(/\n{4,}/g)].map((match) => ({ start: match.index, end: match.index + match[0].length, text: "\n\n" })),
  ];
  const wasted = edits.reduce((sum, { start, end, text: left }) => sum + end - start - left.length, 0);
  // Tables and code use spaces on purpose.
  if (wasted < 16 || /```|\t\S+\t|\|.*\|/.test(text)) return [];
  const first = edits.reduce((a, b) => (b.start < a.start ? b : a));
  return [
    {
      id: "space",
      group: "wording",
      start: first.start,
      end: first.end,
      title: "Empty space has weight too",
      why: `There are ${wasted} spaces and empty lines that say nothing, and they are billed like words.`,
      points: 0,
      fixes: [{ label: "Tidy up", edits }],
    },
  ];
}

const RULES = [hidden, secrets, longCodes, emptySpace];
export const GENERAL_RULES = RULES.length;
export const anyLanguage = (text: string): Note[] => RULES.flatMap((rule) => rule(text));
