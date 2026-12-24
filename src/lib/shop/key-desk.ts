"use client";

import { useSyncExternalStore } from "react";
import type { ProviderId } from "@/lib/ai/types";
import type { Model } from "@/data/models";

/** Opens and closes the panel for the visitor's own key. Any button on the site may ask for it. */
interface Desk {
  isOpen: boolean;
  /** The provider the button needs, for example Google for the exact count of a Gemini model. */
  wanted: ProviderId | null;
}

const closed: Desk = { isOpen: false, wanted: null };
let desk = closed;
const listeners = new Set<() => void>();

function set(next: Desk) {
  desk = next;
  for (const listener of listeners) listener();
}

export const openKeyDesk = (wanted: ProviderId | null = null) => set({ isOpen: true, wanted });
export const closeKeyDesk = () => set(closed);

export const useKeyDesk = (): Desk =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    () => desk,
    () => closed,
  );

/** Whose key a model needs. Open models have no counter of their own that we could ask. */
export const providerOf = ({ maker }: Pick<Model, "maker">): "openai" | "anthropic" | "gemini" | null => (maker === "google" ? "gemini" : maker === "open" ? null : maker);
