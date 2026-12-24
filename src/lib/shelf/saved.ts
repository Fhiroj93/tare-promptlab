"use client";

import { useSyncExternalStore } from "react";

/** Prompts that visitors keep. They are stored in this browser (localStorage) and nowhere else. */
export interface SavedPrompt {
  id: string;
  name: string;
  text: string;
  saved: string;
}

const KEY = "tare-shelf";
const NONE: SavedPrompt[] = [];
let list: SavedPrompt[] | null = null;
const listeners = new Set<() => void>();

const LONGEST_NAME = 200;
const isShort = (value: unknown, longest: number): value is string => typeof value === "string" && value.length <= longest;

function readPrompt(entry: unknown): SavedPrompt[] {
  if (typeof entry !== "object" || entry === null) return [];
  const { id, name, text, saved } = entry as Record<keyof SavedPrompt, unknown>;
  if (!isShort(id, 80) || !isShort(name, LONGEST_NAME) || !isShort(saved, 40) || typeof text !== "string" || !text.trim()) return [];
  return [{ id, name, text, saved }];
}

/** Leaves out every entry we cannot read, so one broken entry does not cost the whole shelf. */
export function readPrompts(json: string): SavedPrompt[] {
  const file: unknown = JSON.parse(json);
  const entries = typeof file === "object" && file !== null && "prompts" in file ? file.prompts : file;
  return Array.isArray(entries) ? entries.flatMap(readPrompt) : [];
}

function read(): SavedPrompt[] {
  if (list) return list;
  try {
    list = readPrompts(localStorage.getItem(KEY) ?? "[]");
  } catch {
    list = [];
  }
  return list;
}

/** Returns false when the browser has no room or blocks storage. */
function write(next: SavedPrompt[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    return false;
  }
  list = next;
  for (const listener of listeners) listener();
  return true;
}

function subscribe(listener: () => void) {
  // Another tab may put something on the shelf.
  const follow = (event: StorageEvent) => {
    if (event.key !== KEY) return;
    list = null;
    listener();
  };
  listeners.add(listener);
  addEventListener("storage", follow);
  return () => {
    listeners.delete(listener);
    removeEventListener("storage", follow);
  };
}

export const useSaved = () => useSyncExternalStore(subscribe, read, () => NONE);

export function savePrompt(name: string, text: string): boolean {
  const saved = new Date().toISOString();
  return write([{ id: crypto.randomUUID(), name: name.trim().slice(0, LONGEST_NAME) || "Without a name", text, saved }, ...read()]);
}

export const removePrompt = (id: string) => write(read().filter((prompt) => prompt.id !== id));

/** Adds prompts from a file. What is already there stays. */
export function addPrompts(more: readonly SavedPrompt[]): number | null {
  const known = new Set(read().map((prompt) => `${prompt.name}\n${prompt.text}`));
  const fresh = more.filter((prompt) => !known.has(`${prompt.name}\n${prompt.text}`)).map((prompt) => ({ ...prompt, id: crypto.randomUUID() }));
  return write([...fresh, ...read()]) ? fresh.length : null;
}

export const asJson = (prompts: readonly SavedPrompt[]) => JSON.stringify({ from: "Tare", prompts }, null, 2);

/** One heading per prompt. The fence is longer than any fence inside the prompt. */
export function asMarkdown(prompts: readonly SavedPrompt[]): string {
  return `# Prompts\n\n${prompts
    .map(({ name, text }) => {
      const longest = Math.max(2, ...[...text.matchAll(/`{3,}/g)].map((match) => match[0].length));
      const fence = "`".repeat(longest + 1);
      return `## ${name.replace(/\s+/g, " ")}\n\n${fence}text\n${text}\n${fence}`;
    })
    .join("\n\n")}\n`;
}
