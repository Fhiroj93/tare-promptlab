import { describe, expect, it } from "vitest";
import { findModel, models, type Model } from "@/data/models";
import { costOf, dayInWords, money, nextPrice, priceOn, rate, ratesFor, share, short } from "@/lib/prices";

const model = (id: string) => findModel(id) as Model;

describe("prices with a start date", () => {
  const flash = model("gemini-3.8-flash");
  it("changes on 1 January 2027 and not a day earlier", () => {
    expect(priceOn(flash, "2026-12-31")).toMatchObject({ input: 0.75, cached: 0.075, output: 3.75 });
    expect(priceOn(flash, "2027-01-01")).toMatchObject({ input: 1.5, cached: 0.15, output: 7.5 });
    expect(priceOn(flash, "2028-06-01")).toMatchObject({ input: 1.5 });
  });
  it("announces the change before it comes, and not after", () => {
    expect(nextPrice(flash, "2026-12-24")).toMatchObject({ from: "2027-01-01", input: 1.5 });
    expect(nextPrice(flash, "2027-01-01")).toBeNull();
    expect(dayInWords("2027-01-01")).toBe("1 January 2027");
  });
});

describe("the bill", () => {
  it("charges the higher rates for the whole request when the prompt is very long", () => {
    const haiku = model("claude-haiku-5-5");
    expect(ratesFor(haiku, "2026-12-24", 100_000)).toMatchObject({ input: 0.1, isLong: false });
    expect(ratesFor(haiku, "2026-12-24", 100_001)).toMatchObject({ input: 0.5, output: 2.5, isLong: true });
    expect(costOf(haiku, "2026-12-24", { input: 200_000, output: 1000 })).toBeCloseTo(0.1025, 6);
  });
  it("counts the kept part of a prompt at the cached price", () => {
    const sonnet = model("claude-sonnet-5-6");
    expect(costOf(sonnet, "2026-12-24", { input: 1_000_000, output: 0, cachedShare: 1 })).toBeCloseTo(0.1, 6);
    expect(costOf(sonnet, "2026-12-24", { input: 1_000_000, output: 0, cachedShare: 0.5 })).toBeCloseTo(1.05, 6);
  });
  it("writes small amounts so that people can read them", () => {
    expect(money(0.0000031)).toBe("$0.0000031");
    expect(money(0.0001)).toBe("$0.0001");
    expect(money(0.0471)).toBe("$0.047");
    expect(money(0.5)).toBe("$0.50");
    expect(money(1234.5)).toBe("$1,234.50");
    expect(money(0)).toBe("$0");
    expect([rate(8), rate(0.75), rate(0.075), rate(0.1), rate(null)]).toEqual(["$8", "$0.75", "$0.075", "$0.10", "not published"]);
  });
  it("shortens big numbers and shares", () => {
    expect([short(1_050_000), short(131_072), short(1234), short(31)]).toEqual(["1.05M", "131K", "1.2K", "31"]);
    expect([share(31, 400_000), share(1, 1_050_000), share(272_000, 400_000), share(0, 5)]).toEqual(["0.008%", "under 0.001%", "68%", "0%"]);
  });
});

describe("the list of models", () => {
  it("has a source, a day and sensible numbers for every model", () => {
    expect(new Set(models.map((item) => item.id)).size).toBe(models.length);
    for (const item of models) {
      expect(item.source).toMatch(/^https:\/\//);
      expect(item.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(item.window).toBeGreaterThanOrEqual(item.maxOutput ?? 0);
      const [first, ...later] = item.prices;
      expect(first.from).toBeUndefined();
      later.reduce((before, period) => {
        expect(period.from && period.from > before).toBe(true);
        return period.from ?? "";
      }, "");
      for (const period of item.prices) {
        expect(period.output).toBeGreaterThan(period.input);
        if (period.cached !== null) expect(period.cached).toBeLessThan(period.input);
      }
    }
  });
});
