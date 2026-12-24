export interface Piece {
  text: string;
  state: "same" | "added" | "removed";
}

/** Words with the space after them, so that putting all pieces together gives the text again. */
const cut = (text: string) => text.match(/\s+|[\p{L}\p{N}\p{M}'’_-]+|[^\s\p{L}\p{N}]/gu) ?? [];

/** Comparing more words than this would block the page, and nobody reads such a list. */
const MOST = 2500;

/** What was added and removed between two texts, word by word (longest common subsequence). */
export function diffWords(before: string, after: string): Piece[] {
  const [a, b] = [cut(before), cut(after)];
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let [endA, endB] = [a.length, b.length];
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }
  const pieces: Piece[] = [];
  const push = (text: string, state: Piece["state"]) => {
    if (!text) return;
    const last = pieces.at(-1);
    if (last?.state === state) last.text += text;
    else pieces.push({ text, state });
  };
  push(a.slice(0, start).join(""), "same");
  const [midA, midB] = [a.slice(start, endA), b.slice(start, endB)];
  if (midA.length > MOST || midB.length > MOST) {
    push(midA.join(""), "removed");
    push(midB.join(""), "added");
  } else {
    const width = midB.length + 1;
    const table = new Uint16Array((midA.length + 1) * width);
    for (let i = midA.length - 1; i >= 0; i--) {
      for (let j = midB.length - 1; j >= 0; j--) {
        table[i * width + j] = midA[i] === midB[j] ? table[(i + 1) * width + j + 1] + 1 : Math.max(table[(i + 1) * width + j], table[i * width + j + 1]);
      }
    }
    let [i, j] = [0, 0];
    while (i < midA.length || j < midB.length) {
      if (i < midA.length && j < midB.length && midA[i] === midB[j]) {
        push(midA[i++], "same");
        j++;
      } else if (j >= midB.length || (i < midA.length && table[(i + 1) * width + j] >= table[i * width + j + 1])) {
        push(midA[i++], "removed");
      } else {
        push(midB[j++], "added");
      }
    }
  }
  push(a.slice(endA).join(""), "same");
  return tidy(pieces);
}

interface Change {
  removed: string;
  added: string;
  /** Words on the longer side. */
  size: number;
}

const wordsIn = (text: string) => text.match(/[\p{L}\p{N}]+/gu)?.length ?? 0;

/**
 * A few shared words in the middle of a large change make it harder to read, so they join the change.
 * Line ends stay, because they keep the paragraphs side by side.
 */
function joins(shared: string, before: Change, after: Change): boolean {
  if (shared.includes("\n")) return false;
  const words = wordsIn(shared);
  return words === 0 || (words <= 3 && Math.min(before.size, after.size) >= 2 * words + 2);
}

function tidy(pieces: Piece[]): Piece[] {
  /** Shared text and changes take turns. Within one change, everything removed comes before everything added. */
  let parts: (string | Change)[] = [];
  for (const { text, state } of pieces) {
    if (state === "same") {
      parts.push(text);
      continue;
    }
    let last = parts.at(-1);
    if (typeof last !== "object") parts.push((last = { removed: "", added: "", size: 0 }));
    last[state] += text;
    last.size = Math.max(wordsIn(last.removed), wordsIn(last.added));
  }
  // Joining makes a change larger, and then its neighbours may join too. A few rounds are enough.
  for (let round = 0; round < 5; round++) {
    const next: (string | Change)[] = [];
    for (let i = 0; i < parts.length; i++) {
      const [before, shared, after] = [next.at(-1), parts[i], parts[i + 1]];
      if (typeof shared === "string" && typeof before === "object" && typeof after === "object" && joins(shared, before, after)) {
        next[next.length - 1] = { removed: before.removed + shared + after.removed, added: before.added + shared + after.added, size: before.size + wordsIn(shared) + after.size };
        i++;
      } else next.push(shared);
    }
    if (next.length === parts.length) break;
    parts = next;
  }
  return parts.flatMap((part): Piece[] => {
    if (typeof part === "string") return [{ text: part, state: "same" }];
    const both: Piece[] = [
      { text: part.removed, state: "removed" },
      { text: part.added, state: "added" },
    ];
    return both.filter(({ text }) => text);
  });
}
