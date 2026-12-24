/**
 * Every model, price and window on this site comes from this file.
 *
 * To correct a price: change the number, set `checked` to today, and keep the link to the official page.
 * To announce a price change: add a period with `from`. The site switches on that day by itself.
 * Leave a number out (null) when the maker has not published it. Never guess.
 */

export type Maker = "openai" | "anthropic" | "google" | "open";

/** How a model cuts text into tokens, see src/lib/tokens/estimate.ts */
export type Cutter =
  /** OpenAI's public list of encodings names this model, so our count is exact. */
  | "o200k"
  /** Not in that list. We use the same encoding and call it an estimate. */
  | "o200k-unlisted"
  | "claude"
  | "gemini-3"
  | "gemini-4"
  | "deepseek";

/** US dollars for one million tokens. */
export interface Rates {
  input: number;
  /** Reading a part of the prompt that the maker has kept from an earlier request. */
  cached: number | null;
  output: number;
}

export interface Period extends Rates {
  /** First day of this price, as YYYY-MM-DD. The first period has none. */
  from?: string;
  /** Other rates for the whole request when the prompt is longer than `over` tokens. */
  long?: Rates & { over: number };
}

export interface Model {
  id: string;
  name: string;
  maker: Maker;
  /** Who sells it at this price, when that is not the maker. */
  seller?: string;
  /** Context window: question and answer together, in tokens. */
  window: number;
  maxOutput: number | null;
  /** The longest prompt, when the maker gives it separately. */
  maxInput?: number;
  cutter: Cutter;
  /** Tokens the maker adds around one message, when we could measure it. The day of the check is in WRAPPING_CHECKED. */
  wrapping?: number;
  /** Oldest first. */
  prices: [Period, ...Period[]];
  free?: string;
  note?: string;
  source: string;
  checked: string;
}

export const makers: Record<Maker, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google",
  open: "Open models",
};

/** We sent the same texts to the makers' own counters on this day and compared. */
export const WRAPPING_CHECKED = "2026-12-24";

const OPENAI = "https://developers.openai.com/api/docs/pricing";
const ANTHROPIC = "https://platform.claude.com/docs/en/about-claude/pricing";
const GOOGLE = "https://aistudio.google.com/docs/pricing";
const DEEPSEEK = "https://api-docs.deepseek.com/quick_start/pricing";
const CHECKED = "2026-12-24";

export const models: Model[] = [
  {
    id: "gpt-6.3-astra",
    name: "GPT-6.3 Astra",
    maker: "openai",
    window: 1_050_000,
    maxInput: 922_000,
    maxOutput: 128_000,
    cutter: "o200k-unlisted",
    prices: [{ input: 8, cached: 0.4, output: 40, long: { over: 272_000, input: 16, cached: 0.8, output: 60 } }],
    source: OPENAI,
    checked: CHECKED,
  },
  {
    id: "gpt-6.2-sol",
    name: "GPT-6.2 Sol",
    maker: "openai",
    window: 1_050_000,
    maxInput: 922_000,
    maxOutput: 128_000,
    cutter: "o200k-unlisted",
    prices: [{ input: 2, cached: 0.1, output: 10, long: { over: 272_000, input: 4, cached: 0.2, output: 15 } }],
    source: OPENAI,
    checked: CHECKED,
  },
  {
    id: "gpt-6.1-terra",
    name: "GPT-6.1 Terra",
    maker: "openai",
    window: 1_050_000,
    maxOutput: 128_000,
    cutter: "o200k-unlisted",
    prices: [{ input: 1, cached: 0.05, output: 5, long: { over: 272_000, input: 2, cached: 0.1, output: 7.5 } }],
    source: OPENAI,
    checked: CHECKED,
  },
  {
    id: "gpt-6-luna",
    name: "GPT-6 Luna",
    maker: "openai",
    window: 1_050_000,
    maxOutput: 128_000,
    cutter: "o200k-unlisted",
    wrapping: 6,
    prices: [{ input: 0.1, cached: 0.01, output: 0.5, long: { over: 272_000, input: 0.2, cached: 0.02, output: 0.75 } }],
    source: OPENAI,
    checked: CHECKED,
  },
  {
    id: "gpt-5.4-mini",
    name: "GPT-5.4 mini",
    maker: "openai",
    window: 400_000,
    maxInput: 272_000,
    maxOutput: 128_000,
    cutter: "o200k",
    prices: [{ input: 0.75, cached: 0.075, output: 4.5 }],
    source: OPENAI,
    checked: CHECKED,
  },
  {
    id: "claude-fable-5-2",
    name: "Claude Fable 5.2",
    maker: "anthropic",
    window: 1_000_000,
    maxOutput: 128_000,
    cutter: "claude",
    prices: [{ input: 8, cached: 0.2, output: 40 }],
    source: ANTHROPIC,
    checked: CHECKED,
  },
  {
    id: "claude-opus-5-6",
    name: "Claude Opus 5.6",
    maker: "anthropic",
    window: 1_000_000,
    maxOutput: 128_000,
    cutter: "claude",
    prices: [{ input: 4, cached: 0.2, output: 20 }],
    source: ANTHROPIC,
    checked: CHECKED,
  },
  {
    id: "claude-sonnet-5-6",
    name: "Claude Sonnet 5.6",
    maker: "anthropic",
    window: 1_000_000,
    maxOutput: 128_000,
    cutter: "claude",
    prices: [{ input: 2, cached: 0.1, output: 10 }],
    source: ANTHROPIC,
    checked: CHECKED,
  },
  {
    id: "claude-haiku-5-5",
    name: "Claude Haiku 5.5",
    maker: "anthropic",
    window: 1_000_000,
    maxOutput: 128_000,
    cutter: "claude",
    prices: [{ input: 0.1, cached: 0.01, output: 0.5, long: { over: 100_000, input: 0.5, cached: 0.05, output: 2.5 } }],
    source: ANTHROPIC,
    checked: CHECKED,
  },
  {
    id: "gemini-4-neon",
    name: "Gemini 4 Neon",
    maker: "google",
    window: 1_048_576,
    maxOutput: 65_536,
    cutter: "gemini-4",
    wrapping: 34,
    prices: [{ input: 3, cached: 0.15, output: 15 }],
    source: GOOGLE,
    checked: CHECKED,
  },
  {
    id: "gemini-4-hydrogen",
    name: "Gemini 4 Hydrogen",
    maker: "google",
    window: 1_048_576,
    maxOutput: 65_536,
    cutter: "gemini-4",
    wrapping: 34,
    prices: [{ input: 1.5, cached: 0.075, output: 7.5 }],
    free: "Has a free tier",
    source: GOOGLE,
    checked: CHECKED,
  },
  {
    id: "gemini-3.8-flash",
    name: "Gemini 3.8 Flash",
    maker: "google",
    window: 1_048_576,
    maxOutput: 65_536,
    cutter: "gemini-3",
    wrapping: 0,
    prices: [
      { input: 0.75, cached: 0.075, output: 3.75 },
      { from: "2027-01-01", input: 1.5, cached: 0.15, output: 7.5 },
    ],
    free: "Has a free tier",
    source: GOOGLE,
    checked: CHECKED,
  },
  {
    id: "gemini-3.5-flash-lite",
    name: "Gemini 3.5 Flash-Lite",
    maker: "google",
    window: 1_048_576,
    maxOutput: 65_536,
    cutter: "gemini-3",
    wrapping: 0,
    prices: [{ input: 0.3, cached: 0.03, output: 2.5 }],
    free: "Has a free tier",
    source: GOOGLE,
    checked: CHECKED,
  },
  {
    id: "gemini-3.1-flash-lite",
    name: "Gemini 3.1 Flash-Lite",
    maker: "google",
    window: 1_048_576,
    maxOutput: 65_536,
    cutter: "gemini-3",
    wrapping: 0,
    prices: [{ input: 0.25, cached: 0.025, output: 1.5 }],
    free: "Has a free tier",
    source: GOOGLE,
    checked: CHECKED,
  },
  {
    id: "gpt-oss-120b",
    name: "gpt-oss 120B",
    maker: "open",
    seller: "Groq",
    window: 131_072,
    maxOutput: 65_536,
    cutter: "o200k",
    prices: [{ input: 0.33, cached: 0.17, output: 0.71 }],
    note: "You can also run it on your own computer. Other sellers have other prices.",
    source: "https://console.groq.com/docs/model/openai/gpt-oss-120b",
    checked: CHECKED,
  },
  {
    id: "gpt-oss-20b",
    name: "gpt-oss 20B",
    maker: "open",
    seller: "Groq",
    window: 131_072,
    maxOutput: 65_536,
    cutter: "o200k",
    prices: [{ input: 0.17, cached: 0.09, output: 0.36 }],
    note: "You can also run it on your own computer. Other sellers have other prices.",
    source: "https://console.groq.com/docs/model/openai/gpt-oss-20b",
    checked: CHECKED,
  },
  {
    id: "deepseek-flash",
    name: "DeepSeek Flash",
    maker: "open",
    seller: "DeepSeek",
    window: 1_000_000,
    maxOutput: 384_000,
    cutter: "deepseek",
    prices: [{ input: 0.3, cached: 0.006, output: 1.2 }],
    note: "Price in busy hours, Monday to Friday 01:00 to 04:00 and 06:00 to 10:00 UTC. At all other times it is half of this.",
    source: DEEPSEEK,
    checked: CHECKED,
  },
  {
    id: "deepseek-v4-pro",
    name: "DeepSeek V4 Pro",
    maker: "open",
    seller: "DeepSeek",
    window: 1_000_000,
    maxOutput: 384_000,
    cutter: "deepseek",
    prices: [{ input: 1.32, cached: 0.044, output: 3.96 }],
    note: "Price in busy hours, Monday to Friday 01:00 to 04:00 and 06:00 to 10:00 UTC. At all other times it is half of this.",
    source: DEEPSEEK,
    checked: CHECKED,
  },
];

export const DEFAULT_MODEL = "gpt-5.4-mini";

export const findModel = (id: string): Model | undefined => models.find((model) => model.id === id);
