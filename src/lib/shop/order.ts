"use client";

import { useEffect, useSyncExternalStore } from "react";
import { DEFAULT_MODEL, findModel, models, type Model } from "@/data/models";
import { samples } from "@/data/samples";

/**
 * What the visitor works on: their prompt, a second one to compare it with, and the model it is for. All tabs share it.
 * It is only a variable in this tab. Nothing is stored or sent, and it is gone when the page reloads.
 */
interface Order {
  text: string;
  second: string;
  model: string;
  /** Tokens in one answer, and how often the prompt is sent. For the price. */
  answer: number;
  times: number;
  /** A page can put another text on the small scale, for example the prompt that is being built. */
  shown: string | null;
  /** What the maker's own counter said, for one text and one model. */
  counted: { text: string; model: string; tokens: number; by: string } | null;
}

const start: Order = { text: samples[0].text, second: "", model: DEFAULT_MODEL, answer: 300, times: 1000, shown: null, counted: null };
let order = start;
const listeners = new Set<() => void>();

export function changeOrder(change: Partial<Order>) {
  order = { ...order, ...change };
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function useOrder(): Order & { chosen: Model } {
  const now = useSyncExternalStore(
    subscribe,
    () => order,
    () => start,
  );
  return { ...now, chosen: findModel(now.model) ?? models[0] };
}

/** Puts a text on the small scale for as long as the page is open. */
export function useOnScale(text: string) {
  useEffect(() => changeOrder({ shown: text }), [text]);
  useEffect(() => () => changeOrder({ shown: null }), []);
}

export const isSample = (text: string) => samples.some((sample) => sample.text === text);

type Locate = (start: number, end: number) => DOMRect | null;
let current: Locate | null = null;

/** The text field on the page tells where its words are, so that the tiles can start there. */
export function wordsAreAt(locate: Locate) {
  current = locate;
  return () => {
    if (current === locate) current = null;
  };
}

export const locateWords: Locate = (from, to) => current?.(from, to) ?? null;
