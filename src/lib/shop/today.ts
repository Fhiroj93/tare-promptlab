"use client";

import { useSyncExternalStore } from "react";
import { models } from "@/data/models";
import type { Day } from "@/lib/prices";

const never = () => () => {};
const today = (): Day => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

/**
 * The visitor's day. Pages are built long before they are read, so prices with a start date are chosen in the browser.
 * Until then the page shows the prices of the day they were checked.
 */
export const useToday = (): Day => useSyncExternalStore(never, today, () => models[0].checked);
