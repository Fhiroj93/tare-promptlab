"use client";

import { useState } from "react";
import type { Model } from "@/data/models";
import { openKeyDesk, providerOf } from "./key-desk";
import { shortName } from "./names";
import { changeOrder } from "./order";
import { useAsker } from "./use-asker";

/** With a key, the maker's own counter gives the exact number. The text is sent only after a click. */
export function useMakerCount(text: string, model: Model) {
  const { session, asking, ask } = useAsker<void>();
  /** What the last question was about. For another text its answer says nothing. */
  const [asked, setAsked] = useState({ text: "", model: "" });
  const provider = providerOf(model);
  const by = provider && shortName({ provider });
  const hasKey = provider !== null && session?.provider === provider;
  const isOurs = asked.text === text && asked.model === model.id;

  function count() {
    if (!provider || !by) return;
    if (!session || !hasKey) return openKeyDesk(provider);
    setAsked({ text, model: model.id });
    void ask(
      async (config, { signal }) => {
        const { PROVIDERS } = await import("@/lib/ai/providers");
        const tokens = await PROVIDERS[provider].countTokens?.(config, text, signal);
        if (tokens !== undefined) changeOrder({ counted: { text, model: model.id, tokens, by } });
      },
      { ...session, model: model.id },
    );
  }

  return {
    by,
    hasKey,
    count,
    isBusy: isOurs && asking.state === "busy",
    problem: isOurs && asking.state === "failed" && asking.error.kind !== "cancelled" ? asking.error.message : "",
  };
}
