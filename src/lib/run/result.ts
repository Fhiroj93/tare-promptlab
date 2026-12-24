import { models, type Model } from "@/data/models";

export interface Run {
  text: string;
  model: string;
  /** Milliseconds for the whole answer, and until its first words. */
  time: number;
  first: number | null;
  /** As the provider counted them. Hidden thinking is part of the output. */
  input?: number;
  output?: number;
}

/** Providers answer with dated names such as "claude-haiku-5-5-20261001". The longest name that fits is the model on our list. */
export function onOurList(id: string): Model | undefined {
  const name = id.replace(/^.*\//, "");
  return [...models].sort((a, b) => b.id.length - a.id.length).find((model) => name === model.id || (name.startsWith(`${model.id}-`) && /^-\d/.test(name.slice(model.id.length))));
}

export const seconds = (milliseconds: number) => `${(milliseconds / 1000).toFixed(milliseconds < 9950 ? 1 : 0)} s`;
