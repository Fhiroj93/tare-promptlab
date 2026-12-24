"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAiSession } from "@/lib/ai/session";
import { AiError, toAiError, type AiConfig } from "@/lib/ai/types";

export type Asking<T> = { state: "idle" } | { state: "busy"; soFar: string } | { state: "failed"; error: AiError; soFar: string } | { state: "done"; result: T };

type Job<T> = (session: AiConfig, options: { signal: AbortSignal; onText: (soFar: string) => void }) => Promise<T>;

/** Runs one request at a time with the visitor's key. It can be stopped, and what has arrived is kept when it fails. */
export function useAsker<T>() {
  const session = useAiSession();
  const [asking, setAsking] = useState<Asking<T>>({ state: "idle" });
  const request = useRef<AbortController | null>(null);

  useEffect(() => () => request.current?.abort(), []);

  const ask = useCallback(
    async (job: Job<T>, config: AiConfig | null = session) => {
      if (!config) return;
      request.current?.abort();
      const controller = new AbortController();
      request.current = controller;
      const isCurrent = () => request.current === controller;
      let soFar = "";
      let frame = 0;
      setAsking({ state: "busy", soFar });
      try {
        const result = await job(config, {
          signal: controller.signal,
          // Answers arrive in many small pieces. Showing them once per frame is enough.
          onText: (text) => {
            soFar = text;
            frame ||= requestAnimationFrame(() => {
              frame = 0;
              if (isCurrent() && !controller.signal.aborted) setAsking((now) => (now.state === "busy" ? { state: "busy", soFar } : now));
            });
          },
        });
        if (isCurrent()) setAsking({ state: "done", result });
      } catch (caught) {
        if (isCurrent()) setAsking({ state: "failed", error: toAiError(caught), soFar });
      }
    },
    [session],
  );

  const stop = useCallback(() => request.current?.abort(), []);
  const reset = useCallback(() => {
    request.current?.abort();
    request.current = null;
    setAsking({ state: "idle" });
  }, []);

  return { session, asking, ask, stop, reset };
}
