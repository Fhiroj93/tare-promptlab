/** What a piece of text is, seen from the outside. Each kind of tile looks different. */
export const KIND = { word: 0, cut: 1, sign: 2, digits: 3, part: 4 } as const;
export type Kind = (typeof KIND)[keyof typeof KIND];

/** How many tokens of each sort a text has. Other tokenizers treat each sort differently, see estimate.ts */
export interface Mix {
  word: number;
  /** Single digits, not tokens: some makers count every digit. */
  digits: number;
  sign: number;
  space: number;
  indic: number;
  cjk: number;
  otherScript: number;
  /** Tokens that hold only a part of a character. */
  part: number;
}

/** A text on the scale. Lists have one entry per token. They are typed arrays, so 250,000 tokens travel between threads at once. */
export interface Weighing {
  count: number;
  ids: Uint32Array;
  /** Where the characters of a token start and end in the text. Tokens that share one character have the same place. */
  starts: Uint32Array;
  ends: Uint32Array;
  kinds: Uint8Array;
  mix: Mix;
  characters: number;
  words: number;
}

/** What the tokenizer's own list holds for an id: text, or bytes when the token is not a whole character. */
export type Piece = string | readonly number[];

export const NOTHING: Weighing = {
  count: 0,
  ids: new Uint32Array(),
  starts: new Uint32Array(),
  ends: new Uint32Array(),
  kinds: new Uint8Array(),
  mix: { word: 0, digits: 0, sign: 0, space: 0, indic: 0, cjk: 0, otherScript: 0, part: 0 },
  characters: 0,
  words: 0,
};
