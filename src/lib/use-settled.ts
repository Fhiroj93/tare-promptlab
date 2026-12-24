"use client";

import { useDeferredValue, useEffect, useState } from "react";

/** The value as it was when it last stayed the same for a moment. Keeps labels from flickering while someone types. */
export function useSettled<T>(value: T, delay: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return settled;
}

/** For work that takes long with a long text. Typing comes first, and a very long text is only handed over after a pause. */
export function useCalmText(text: string): string {
  const settled = useSettled(text, 500);
  return useDeferredValue(text.length > 30_000 ? settled : text);
}
