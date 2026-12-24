import { expect, it } from "vitest";
import { onOurList, seconds } from "@/lib/run/result";
import { fill, variablesOf } from "@/lib/run/variables";
import { newNumbersIn } from "@/lib/review/rewrite";
import { tiltOf } from "@/lib/scale/balance";

it("finds every place once and fills it with plain text", () => {
  const text = "Dear {{ name }}, your {{thing}} is {{ready or not}}. Bye {{name}}";
  expect(variablesOf(text, "And {{city}}")).toEqual(["name", "thing", "ready or not", "city"]);
  // "$&" and braces in a value must not start another replacement.
  expect(fill(text, { name: "$& {{thing}}", thing: "tea" })).toBe("Dear $& {{thing}}, your tea is {{ready or not}}. Bye $& {{thing}}");
});

it("knows a model by its dated name", () => {
  expect(onOurList("gpt-6-luna-2026-10-01")?.id).toBe("gpt-6-luna");
  expect(onOurList("models/gemini-3.5-flash-lite")?.id).toBe("gemini-3.5-flash-lite");
  expect(onOurList("openai/gpt-oss-120b")?.name).toMatch(/120b/i);
  expect(onOurList("gpt-6-luna-mini")).toBeUndefined();
  expect(onOurList("something-else")).toBeUndefined();
});

it("writes times that can be compared", () => expect([850, 3240, 12_400].map(seconds)).toEqual(["0.8 s", "3.2 s", "12 s"]));

it("tilts to the heavier side and shows small differences", () => {
  expect(tiltOf(0, 0)).toBe(0);
  expect(tiltOf(10, 10)).toBe(0);
  expect(tiltOf(100, 101)).toBeGreaterThan(0.1);
  expect(tiltOf(30, 0)).toBe(-1);
});

it.each([
  ["Task 1: Write [number] titles. Task 2: Translate them.\n1. Read\n2) Write", []],
  ["Use at most 120 words and 3 examples.", ["120", "3"]],
  ["Keep the 5 birds. Step 3 has 2.5 parts.", ["2.5"]],
])("finds numbers that a rewrite made up: %s", (prompt, numbers) => {
  expect(newNumbersIn(prompt, "List 5 birds")).toEqual(numbers);
});
