import type { Model, Period, Rates } from "@/data/models";

/** Days are written as YYYY-MM-DD everywhere, so comparing two of them as text gives the right order. */
export type Day = string;

/** The price that counts on a day. */
export function priceOn(model: Model, day: Day): Period {
  return model.prices.findLast((period) => !period.from || period.from <= day) ?? model.prices[0];
}

/** The next price change after a day, if the maker has announced one. */
export function nextPrice(model: Model, day: Day): (Period & { from: Day }) | null {
  const next = model.prices.find((period) => period.from !== undefined && period.from > day);
  return next?.from ? { ...next, from: next.from } : null;
}

/** Some makers charge more for the whole request when the prompt is very long. */
export function ratesFor(model: Model, day: Day, promptTokens: number): Rates & { isLong: boolean } {
  const period = priceOn(model, day);
  const { long } = period;
  if (long && promptTokens > long.over) return { input: long.input, cached: long.cached, output: long.output, isLong: true };
  return { input: period.input, cached: period.cached, output: period.output, isLong: false };
}

export interface Use {
  /** Tokens in the prompt, the kept part included. */
  input: number;
  output: number;
  /** How much of the prompt is read from the maker's cache, 0 to 1. Counts as normal input when there is no cached price. */
  cachedShare?: number;
}

/** What one request costs in US dollars, before tax. */
export function costOf(model: Model, day: Day, { input, output, cachedShare = 0 }: Use): number {
  const rates = ratesFor(model, day, input);
  const kept = input * Math.min(1, Math.max(0, cachedShare));
  return ((input - kept) * rates.input + kept * (rates.cached ?? rates.input) + output * rates.output) / 1_000_000;
}

const LARGE = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/** Dollars with as many decimals as the number needs: $0.0000031, $0.047, $12.30 */
export function money(dollars: number): string {
  if (!Number.isFinite(dollars)) return "not published";
  if (dollars === 0) return "$0";
  if (dollars >= 0.995) return LARGE.format(dollars);
  // Two digits that mean something, and never "3.1e-6".
  const decimals = Math.min(12, Math.max(2, 1 - Math.floor(Math.log10(dollars))));
  const text = dollars.toFixed(decimals);
  return `$${text.replace(/(\.\d\d+?)0+$/, "$1")}`;
}

/** Prices in the list: $8, $0.75, $0.075 */
export const rate = (dollars: number | null) => (dollars === null ? "not published" : `$${dollars >= 0.1 && !Number.isInteger(dollars) ? dollars.toFixed(2) : dollars}`);

const WHOLE = new Intl.NumberFormat("en-US");
export const whole = (value: number) => WHOLE.format(Math.round(value));

/** 1,050,000 as 1.05M, 131,072 as 131K. For places where the exact number would not help. */
export function short(value: number): string {
  if (value >= 999_500) return `${Number((value / 1_000_000).toFixed(2))}M`;
  if (value >= 9_995) return `${Math.round(value / 1000)}K`;
  if (value >= 1000) return `${Number((value / 1000).toFixed(1))}K`;
  return String(Math.round(value));
}

/** A share of the window. Very small shares stay readable: "under 0.001%". */
export function share(part: number, all: number): string {
  const percent = (part / all) * 100;
  if (percent === 0) return "0%";
  if (percent < 0.001) return "under 0.001%";
  if (percent < 1) return `${Number(percent.toPrecision(1))}%`;
  return percent < 10 ? `${Number(percent.toFixed(1))}%` : `${whole(percent)}%`;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** 2027-01-01 as 1 January 2027. */
export function dayInWords(day: Day): string {
  const [year, month, date] = day.split("-").map(Number);
  return `${date} ${MONTHS[month - 1]} ${year}`;
}
