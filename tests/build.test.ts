import { describe, expect, it } from "vitest";
import { starters } from "@/data/blocks";
import { checkAnswer, cleanName, exampleFor, promptFor, schemaFor, type Form } from "@/lib/build/json-prompt";
import { composePrompt, withLine } from "@/lib/build/system-prompt";
import { review } from "@/lib/review/review";

const form: Form = {
  task: "Read the event notice and pull out the facts.",
  isList: false,
  fields: [
    { id: 1, name: "Title", kind: "text", meaning: "name of the event", choices: [], canBeEmpty: false },
    { id: 2, name: "startDate", kind: "text", meaning: "YYYY-MM-DD", choices: [], canBeEmpty: true },
    { id: 3, name: "kind", kind: "choice", meaning: "", choices: ["talk", "concert"], canBeEmpty: false },
    { id: 4, name: "price", kind: "number", meaning: "in rupees", choices: [], canBeEmpty: true },
    { id: 5, name: "title", kind: "text", meaning: "the same name twice is left out", choices: [], canBeEmpty: false },
    { id: 6, name: " ", kind: "text", meaning: "", choices: [], canBeEmpty: false },
  ],
};

describe("JSON prompts", () => {
  it("cleans names", () => {
    expect(["Start Date", "startDate", "_x!", "ಹೆಸರು"].map(cleanName)).toEqual(["start_date", "start_date", "x", "ಹೆಸರು"].map((name) => cleanName(name)));
    expect(cleanName("Start Date")).toBe("start_date");
  });
  it("writes a schema that strict output modes accept", () => {
    expect(schemaFor(form)).toEqual({
      type: "object",
      properties: {
        title: { type: "string", description: "name of the event" },
        start_date: { type: ["string", "null"], description: "YYYY-MM-DD" },
        kind: { type: "string", enum: ["talk", "concert"] },
        price: { type: ["number", "null"], description: "in rupees" },
      },
      required: ["title", "start_date", "kind", "price"],
      additionalProperties: false,
    });
  });
  it("accepts its own example, alone and as a list", () => {
    expect(checkAnswer(form, JSON.stringify(exampleFor(form)))).toEqual({ problems: [], isClean: true });
    const list = { ...form, isList: true };
    expect(checkAnswer(list, JSON.stringify({ items: exampleFor(list) })).problems).toEqual([]);
    expect(promptFor(list)).toContain('answer {"items": []}');
  });
  it("says what is wrong with an answer", () => {
    expect(checkAnswer(form, 'Sure! ```json\n{"title": 5, "kind": "party", "price": null, "extra": 1}\n```').problems).toEqual([
      "There are words or a code fence around the JSON. Programs that read it will stumble.",
      "“title” should be a text, not 5.",
      "“start_date” is missing.",
      "“kind” should be one of talk, concert, not \"party\".",
      "“extra” is not in your list of fields.",
    ]);
    expect(checkAnswer(form, "no idea").problems).toEqual(["There is no JSON in this text."]);
    expect(checkAnswer(form, '{"title": "a",}').problems[0]).toMatch(/not valid JSON/);
  });
});

describe("system prompts", () => {
  it("leaves out empty blocks and puts facts into tags", () => {
    expect(composePrompt({ role: "You are a guide.", task: "", facts: "It is late." })).toBe("You are a guide.\n\n## Facts\n<facts>\nIt is late.\n</facts>");
  });
  it("adds a line only once", () => {
    expect(withLine(withLine("- a", "- b"), "- b")).toBe("- a\n- b");
  });
  it.each(starters)("$name passes our own review", ({ text }) => {
    const { score, notes } = review(composePrompt(text));
    expect(score, notes.map((note) => note.title).join(", ")).toBeGreaterThanOrEqual(90);
  });
});
