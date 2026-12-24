import { expect, it } from "vitest";
import { diffWords } from "@/lib/text/word-diff";

const side = (pieces: ReturnType<typeof diffWords>, drop: "added" | "removed") =>
  pieces
    .filter((piece) => piece.state !== drop)
    .map((piece) => piece.text)
    .join("");

it.each([
  ["Write a good text about tea.", "Write three lines about green tea."],
  ["", "Something new"],
  ["Gone", ""],
  ["same\n\nlines", "same\n\nlines"],
  ["నాకు టీ కావాలి", "నాకు కాఫీ కావాలి"],
  ["a b c d e", "e d c b a"],
])("loses nothing: %s -> %s", (before, after) => {
  const pieces = diffWords(before, after);
  expect(side(pieces, "added")).toBe(before);
  expect(side(pieces, "removed")).toBe(after);
});

it("joins stray words of a large change, and keeps paragraphs apart", () => {
  const before = "Hi! Could you please help me with something. I need a really good blog post about coffee, detailed but short. Thanks!";
  const after = "Write a blog post about the history of coffee with [number] paragraphs for [reader]. End with one open question.";
  const pieces = diffWords(before, after);
  expect(side(pieces, "added")).toBe(before);
  expect(side(pieces, "removed")).toBe(after);
  expect(pieces.length).toBeLessThanOrEqual(5);
  expect(diffWords("One old line\n\nTwo old lines", "One new line\n\nTwo new lines").filter((piece) => piece.state === "same").map((piece) => piece.text)).toEqual(["One ", " line\n\nTwo ", " lines"]);
});

it("shows a replaced phrase as one change", () => {
  expect(diffWords("Make it really very nice now", "Make it quite short now").filter((piece) => piece.state !== "same")).toEqual([
    { text: "really very nice", state: "removed" },
    { text: "quite short", state: "added" },
  ]);
});
