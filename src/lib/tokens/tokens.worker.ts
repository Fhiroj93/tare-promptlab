import ranks from "gpt-tokenizer/bpeRanks/o200k_base";
import { encode } from "gpt-tokenizer/encoding/o200k_base";
import { cut } from "./cut";
import type { Piece } from "./types";

/** Text that looks like a control sign of the model, such as <|endoftext|>, is only text when a visitor writes it. */
const asText = { disallowedSpecial: new Set<string>() };
const pieceOf = (id: number): Piece => (ranks as readonly Piece[])[id];

self.onmessage = ({ data }: MessageEvent<{ turn: number; text: string }>) => {
  const { turn, text } = data;
  const weighing = cut(text, encode(text, asText), pieceOf);
  const { ids, starts, ends, kinds } = weighing;
  self.postMessage({ turn, weighing }, { transfer: [ids.buffer, starts.buffer, ends.buffer, kinds.buffer] });
};
