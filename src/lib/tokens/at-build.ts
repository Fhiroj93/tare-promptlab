import ranks from "gpt-tokenizer/bpeRanks/o200k_base";
import { encode } from "gpt-tokenizer/encoding/o200k_base";
import { cut } from "./cut";
import type { Piece, Weighing } from "./types";

/**
 * The same cut as in the worker, for texts we know when the site is built: samples and the prompts on the shelf.
 * Import this only from server components, so that the word list of the tokenizer never lands in the page.
 */
export function weighNow(text: string): Weighing {
  return cut(text, encode(text, { disallowedSpecial: new Set<string>() }), (id) => (ranks as readonly Piece[])[id]);
}

/** Typed arrays cannot be sent from a server component. Plain lists can. */
export interface Packed {
  ids: number[];
  starts: number[];
  ends: number[];
  kinds: number[];
  rest: Pick<Weighing, "count" | "mix" | "characters" | "words">;
}

export function packed(text: string): Packed {
  const { ids, starts, ends, kinds, ...rest } = weighNow(text);
  return { ids: [...ids], starts: [...starts], ends: [...ends], kinds: [...kinds], rest };
}
