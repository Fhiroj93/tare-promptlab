"use client";

import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { counter } from "./counter";
import { NOTHING, type Weighing } from "./types";

export interface Reading {
  /** The newest finished weighing. While a new text is on the scale this is still the one before. */
  weighing: Weighing;
  /** The text that `weighing` belongs to. */
  text: string;
  isBusy: boolean;
  /** The tokenizer could not be loaded, for example without a connection. */
  isBroken: boolean;
  /** The tokenizer has answered at least once. Before that it may still be on its way. */
  isReady: boolean;
}

/** Weighs a text in the background, each time it changes. */
export function useWeighing(text: string, start?: Weighing): Reading {
  const place = useId();
  const isReady = useSyncExternalStore(
    counter.whenReady,
    () => counter.isReady,
    () => false,
  );
  const [reading, setReading] = useState(() => ({ weighing: start ?? NOTHING, text: start ? text : "", isBroken: false }));

  useEffect(() => {
    let isCurrent = true;
    const show = (weighing: Weighing | null) => {
      if (isCurrent) setReading((last) => (weighing ? { weighing, text, isBroken: false } : { ...last, isBroken: true }));
    };
    if (!text) {
      queueMicrotask(() => show(NOTHING));
    } else {
      const known = counter.weigh(place, text, show);
      if (known) queueMicrotask(() => show(known));
    }
    return () => {
      isCurrent = false;
    };
  }, [place, text]);

  return { ...reading, isReady, isBusy: reading.text !== text && !reading.isBroken };
}
