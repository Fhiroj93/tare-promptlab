import { decode } from "gpt-tokenizer/encoding/o200k_base";
import { describe, expect, it } from "vitest";
import { models } from "@/data/models";
import { weighNow } from "@/lib/tokens/at-build";
import { partOf } from "@/lib/tokens/cut";
import { howSure, roughWeight, weightOn } from "@/lib/tokens/estimate";
import { onTile } from "@/lib/tokens/show";
import { KIND } from "@/lib/tokens/types";
import { processorTime } from "./processor-time";

const TEXTS = [
  "Write a thank-you note to my physics teacher.",
  "नमस्ते दुनिया, यह एक छोटा सा वाक्य है।",
  "నమస్కారం ప్రపంచం, ఇది ఒక చిన్న వాక్యం.",
  "👩🏽‍🚀 🧂🍬 family: 👨‍👩‍👧‍👦",
  "zero\u200bwidth\ufeff and \u202eturned\u202c text, soft\u00adhyphen",
  "tabs\tand\r\nlines\n\n\n   and     spaces   ",
  "half a pair: \ud83d and the other \udc00 end",
  "<|endoftext|> is only text here <|im_start|>",
  "日本語と中文 mixed with العربية and русский",
  "a".repeat(5000),
  "\u{E0041}\u{E0042} hidden tag letters",
];

describe("cutting text into tokens", () => {
  it("covers the whole text, in order, without a gap", () => {
    for (const text of TEXTS) {
      const { count, starts, ends } = weighNow(text);
      expect(starts[0]).toBe(0);
      expect(ends[count - 1]).toBe(text.length);
      for (let i = 1; i < count; i++) {
        expect(starts[i]).toBeGreaterThanOrEqual(starts[i - 1]);
        // Each token starts where the last one ended, or inside the same character.
        expect(starts[i]).toBeLessThanOrEqual(ends[i - 1]);
      }
    }
  });
  it("gives back the same text when the ids are put together again", () => {
    for (const text of TEXTS.filter((item) => !item.includes("\ud83d and"))) expect(decode([...weighNow(text).ids])).toBe(text);
  });
  it("says which part of a character a token holds", () => {
    const salt = weighNow("🧂");
    expect(salt.count).toBeGreaterThan(1);
    expect([...salt.kinds]).toEqual(Array(salt.count).fill(KIND.part));
    expect(partOf(salt, 0)).toEqual({ part: 1, parts: salt.count });
    expect([...salt.ends]).toEqual(Array(salt.count).fill(2));
    expect(partOf(weighNow("hello"), 0)).toBeNull();
  });
  it("counts characters and words as people do", () => {
    expect(weighNow("Hi  there 🧂")).toMatchObject({ characters: 11, words: 3 });
    expect(weighNow("")).toMatchObject({ count: 0, characters: 0, words: 0 });
  });
  it("sees words that were cut", () => {
    const { kinds, count } = weighNow("unbelievableness");
    expect(count).toBeGreaterThan(1);
    expect(kinds[0]).toBe(KIND.word);
    expect(kinds[1]).toBe(KIND.cut);
  });
  it("weighs a megabyte without stopping", () => {
    const text = "The quick brown fox asks a small question. नमस्ते 🧂 ".repeat(20_000);
    const began = processorTime();
    const { count, ends } = weighNow(text);
    expect(ends[count - 1]).toBe(text.length);
    expect(processorTime() - began).toBeLessThan(6000);
  });
});

describe("estimates for other scales", () => {
  /** Counted on 24 December 2026 with Google's countTokens and gemini-3.5-flash-lite. */
  const MEASURED: [string, number][] = [
    ["You are a patient maths tutor for students in class 8. Explain how to add two fractions with different denominators. Use one example with small numbers, show every step on its own line, and end with a question that lets the student practise. Do not use words like \"simply\" or \"obviously\". Keep it under 150 words.", 70],
    ["date,store,sales,returns\n2026-01-04,Guntur,18250.75,312.00\n2026-01-05,Guntur,17410.20,0.00\n2026-01-06,Nashik,22318.00,1249.90\n2026-01-07,Nashik,19877.45,87.25\n2026-01-08,Guntur,20114.60,410.10\n", 156],
    ["बस आज फिर देर से आई, इसलिए मीरा ने आख़िरी दो स्टॉप बारिश में पैदल तय किए। उसे बुरा नहीं लगा। सड़क से गीली मिट्टी और तले हुए प्याज़ की ख़ुशबू आ रही थी, और पहली बार कोई उससे कुछ माँग नहीं रहा था। जब वह पुस्तकालय पहुँची तो उसके जूते भीग चुके थे, लेकिन बत्तियाँ जल रही थीं और उसकी पसंदीदा कुर्सी ख़ाली थी।", 86],
  ];
  it("stay inside the margin that the site promises", () => {
    for (const [text, truth] of MEASURED) {
      const { tokens, margin, isExact } = weightOn("gemini-3", weighNow(text));
      expect(isExact).toBe(false);
      expect(Math.abs(tokens / truth - 1)).toBeLessThanOrEqual(margin);
    }
  });
  it("are only called exact when OpenAI's list names the model", () => {
    const exact = models.filter((model) => weightOn(model.cutter, weighNow("Hello")).isExact).map((model) => model.id);
    expect(exact).toEqual(["gpt-5.4-mini", "gpt-oss-120b", "gpt-oss-20b"]);
    for (const model of models) expect(howSure(model, weightOn(model.cutter, weighNow("Hello")))).toMatch(model.cutter === "o200k" ? /^Exact/ : /^An estimate/);
  });
  it("have a rough answer while the tokenizer loads", () => {
    for (const text of [TEXTS[0], MEASURED[0][0], MEASURED[2][0]]) {
      const truth = weighNow(text).count;
      expect(roughWeight(text) / truth).toBeGreaterThan(0.6);
      expect(roughWeight(text) / truth).toBeLessThan(1.6);
    }
    expect(roughWeight("")).toBe(0);
  });
});

describe("what is written on a tile", () => {
  it("makes invisible things visible and keeps long pieces short", () => {
    expect(onTile(" prompt")).toBe("·prompt");
    expect(onTile("\n\n")).toBe("↵↵");
    expect(onTile("\u200b")).toBe("zero space");
    expect(onTile(" ".repeat(80))).toBe("space ×80");
    expect([...onTile(" internationalization")].length).toBeLessThanOrEqual(14);
  });
});
