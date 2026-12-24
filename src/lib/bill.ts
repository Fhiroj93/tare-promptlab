import type { Model } from "@/data/models";
import { costOf, type Day } from "@/lib/prices";

export interface Usage {
  /** Tokens of the prompt on a model's own scale. */
  promptOn: (model: Model) => number;
  answer: number;
  times: number;
  /** 0 to 1 */
  cachedShare: number;
}

export interface Bill {
  model: Model;
  prompt: number;
  /** Dollars for all requests. */
  sum: number;
  /** The prompt and the answer do not fit in the window, or the prompt alone is too long. */
  isTooLong: boolean;
}

/** What the same work costs on every model, cheapest first. Models it does not fit on come last. */
export function billsFor(models: readonly Model[], day: Day, { promptOn, answer, times, cachedShare }: Usage): Bill[] {
  return models
    .map((model) => {
      const prompt = promptOn(model) + (model.wrapping ?? 0);
      const output = Math.min(answer, model.maxOutput ?? answer);
      return {
        model,
        prompt,
        sum: costOf(model, day, { input: prompt, output, cachedShare }) * times,
        isTooLong: prompt > (model.maxInput ?? model.window) || prompt + output > model.window,
      };
    })
    .sort((a, b) => Number(a.isTooLong) - Number(b.isTooLong) || a.sum - b.sum);
}
