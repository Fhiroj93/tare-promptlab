"use client";

import type { Model } from "@/data/models";
import { roughWeight, weightOn } from "@/lib/tokens/estimate";
import type { Weighing } from "@/lib/tokens/types";
import { useWeighing, type Reading } from "@/lib/tokens/use-weighing";
import { useOrder } from "./order";

export interface Weight {
  reading: Reading;
  /** The words alone. This is what the scale shows. */
  net: number;
  /** What the maker adds around a message. Null when we do not know. */
  wrapping: number | null;
  /** What is billed: words and wrapping. */
  total: number;
  isExact: boolean;
  /** 0.1 means up to about 10% more or less. */
  margin: number;
  /** Set when the maker's own counter gave the number. */
  countedBy: string | null;
  /** The tokenizer is not there yet, or did not load. */
  isRough: boolean;
}

/** The weight of a text on one model's scale. */
export function useWeight(text: string, model: Model, start?: Weighing): Weight {
  const reading = useWeighing(text, start);
  const { counted } = useOrder();
  const wrapping = model.wrapping ?? null;
  if (counted && counted.model === model.id && counted.text === text && text) {
    // Google and OpenAI count the wrapping too, and we know how much that is.
    const net = Math.max(0, counted.tokens - (wrapping ?? 0));
    return { reading, net, wrapping, total: counted.tokens, isExact: true, margin: 0, countedBy: counted.by, isRough: false };
  }
  const isRough = reading.isBroken || (reading.isBusy && !reading.isReady);
  const { tokens, isExact, margin } = isRough ? { tokens: roughWeight(text), isExact: false, margin: 0.4 } : weightOn(model.cutter, reading.weighing);
  return { reading, net: tokens, wrapping, total: tokens ? tokens + (wrapping ?? 0) : 0, isExact, margin, countedBy: null, isRough };
}
