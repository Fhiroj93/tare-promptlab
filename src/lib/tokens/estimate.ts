import type { Cutter, Model } from "@/data/models";
import type { Mix, Weighing } from "./types";

/**
 * How we turn OpenAI's cut into the weight on another maker's scale.
 *
 * Google: we counted 18 texts (letters, instructions, code, JSON, tables, addresses and nine other languages) with
 * Google's own counter on 24 December 2026 and fitted one factor per sort of token. Google counts every digit on its own.
 * Anthropic: there is no public tokenizer. Its documentation says that a million tokens are about 555,000 words or
 * 2.5 million characters, so the factors are chosen to meet that.
 * DeepSeek: not measured, so the margin is wide.
 */
const FACTORS: Record<Exclude<Cutter, "o200k" | "o200k-unlisted">, Mix> = {
  "gemini-3": { word: 1.01, digits: 1, sign: 1.03, space: 1.75, indic: 0.83, cjk: 0.84, otherScript: 1, part: 0.8 },
  "gemini-4": { word: 1.01, digits: 1, sign: 1.03, space: 1.75, indic: 0.94, cjk: 0.84, otherScript: 1, part: 0.8 },
  claude: { word: 1.55, digits: 0.8, sign: 1.4, space: 1.4, indic: 1.6, cjk: 1.3, otherScript: 1.5, part: 1.2 },
  deepseek: { word: 1.05, digits: 0.5, sign: 1.05, space: 1.05, indic: 1.4, cjk: 0.9, otherScript: 1.2, part: 1.1 },
};

/** How far off the estimate can be, for Latin letters and for other writing. */
const MARGINS: Record<Cutter, { latin: number; other: number }> = {
  o200k: { latin: 0, other: 0 },
  "o200k-unlisted": { latin: 0, other: 0 },
  "gemini-3": { latin: 0.1, other: 0.25 },
  "gemini-4": { latin: 0.1, other: 0.2 },
  claude: { latin: 0.25, other: 0.5 },
  deepseek: { latin: 0.25, other: 0.5 },
};

export interface Weight {
  tokens: number;
  isExact: boolean;
  /** 0.1 means that the true number can be about 10% higher or lower. 0 for an estimate without a known margin. */
  margin: number;
}

export function weightOn(cutter: Cutter, { count, mix }: Pick<Weighing, "count" | "mix">): Weight {
  if (cutter === "o200k") return { tokens: count, isExact: true, margin: 0 };
  if (cutter === "o200k-unlisted") return { tokens: count, isExact: false, margin: 0 };
  const factors = FACTORS[cutter];
  let tokens = 0;
  for (const sort of Object.keys(factors) as (keyof Mix)[]) tokens += mix[sort] * factors[sort];
  const foreign = mix.indic + mix.cjk + mix.otherScript + mix.part;
  const share = count ? Math.min(1, foreign / count) : 0;
  const { latin, other } = MARGINS[cutter];
  return { tokens: count ? Math.max(1, Math.round(tokens)) : 0, isExact: false, margin: Math.round((latin + (other - latin) * share) * 20) / 20 };
}

/** One sentence under every estimate: where the number comes from and how far off it can be. */
export function howSure(model: Model, weight: Weight): string {
  if (weight.isExact) return model.maker === "open" ? "Exact. OpenAI publishes this model's tokenizer, and it runs here in your browser." : "Exact. OpenAI's public list names the tokenizer of this model, and it runs here in your browser.";
  if (model.cutter === "o200k-unlisted") return "An estimate. OpenAI has not said how GPT-6 cuts text. On 24 December 2026 we checked nine texts with GPT-6 Luna, and all nine matched this count.";
  const margin = `${Math.round(weight.margin * 100)}%`;
  if (model.cutter === "claude") return `An estimate. Anthropic keeps its tokenizer private, so the true number can be up to ${margin} higher or lower.`;
  if (model.cutter === "deepseek") return `An estimate that we have not measured. The true number can be up to ${margin} higher or lower.`;
  return `An estimate, usually within ${margin}. We compared 18 texts with Google's own counter on 24 December 2026.`;
}

/** Used only until the tokenizer has loaded, or if it cannot load. Roughly right for most writing. */
export function roughWeight(text: string): number {
  let units = 0;
  for (const character of text.length > 20_000 ? text.slice(0, 20_000) : text) {
    const code = character.codePointAt(0) as number;
    units += code < 0x250 ? 0.23 : code < 0x900 ? 0.35 : code < 0xe00 ? 0.37 : code < 0x10000 ? 0.9 : 2.5;
  }
  if (text.length > 20_000) units *= text.length / 20_000;
  return Math.max(text.trim() ? 1 : 0, Math.round(units));
}
