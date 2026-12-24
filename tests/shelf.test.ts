import { describe, expect, it } from "vitest";
import { models } from "@/data/models";
import { kinds, shelf } from "@/data/shelf";
import { billsFor } from "@/lib/bill";
import { review } from "@/lib/review/review";
import { asJson, asMarkdown, readPrompts, type SavedPrompt } from "@/lib/shelf/saved";

describe("the prompts on the shelf", () => {
  it("has 25, five of each kind, all with their own name", () => {
    expect(shelf).toHaveLength(25);
    expect(new Set(shelf.map((prompt) => prompt.name)).size).toBe(25);
    for (const kind of kinds) expect(shelf.filter((prompt) => prompt.kind === kind)).toHaveLength(5);
  });
  it.each(shelf)("$name passes our own review", ({ text }) => {
    const { score, notes } = review(text);
    expect(score, notes.map((note) => `${note.title} (${text.slice(note.start, note.end)})`).join(", ")).toBeGreaterThanOrEqual(90);
  });
});

describe("saved prompts", () => {
  const prompts: SavedPrompt[] = [
    { id: "1", name: "Tea", text: "Write about tea.\n```js\nlet a = 1;\n```", saved: "2026-12-24T10:00:00.000Z" },
    { id: "2", name: "తెలుగు", text: "రేపు ఉదయం", saved: "2026-12-24T10:00:00.000Z" },
  ];
  it("come back from a file as they were", () => expect(readPrompts(asJson(prompts))).toEqual(prompts));
  it("skip broken entries, but keep the rest", () => {
    expect(readPrompts(JSON.stringify([{ id: 5 }, prompts[1], null, { ...prompts[0], text: " " }]))).toEqual([prompts[1]]);
    expect(readPrompts('{"other": 1}')).toEqual([]);
  });
  it("use a longer fence when the prompt has one", () => expect(asMarkdown(prompts)).toContain("## Tea\n\n````text\nWrite about tea.\n```js"));
});

describe("the bill", () => {
  const use = { promptOn: () => 1000, answer: 500, times: 10_000, cachedShare: 0 };
  it("sorts by price and adds up", () => {
    const bills = billsFor(models, "2026-12-24", use);
    expect(bills.map((bill) => bill.sum)).toEqual([...bills.map((bill) => bill.sum)].sort((a, b) => a - b));
    const { model, sum, prompt } = bills[3];
    expect(sum).toBeCloseTo(((prompt * model.prices[0].input + 500 * model.prices[0].output) / 1e6) * 10_000, 6);
  });
  it("puts models that are too small last", () => {
    const bills = billsFor(models, "2026-12-24", { ...use, promptOn: () => 500_000 });
    const first = bills.findIndex((bill) => bill.isTooLong);
    expect(first).toBeGreaterThan(0);
    expect(bills.slice(first).every((bill) => bill.isTooLong)).toBe(true);
  });
});
