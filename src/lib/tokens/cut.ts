import { KIND, type Kind, type Mix, type Piece, type Weighing } from "./types";

type Sort = keyof Mix;

const INDIC = /[\u0900-\u0dff]/;
const CJK = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uf900-\ufaff]/;
const LETTER = /\p{L}|\p{M}/u;
const LATIN = /^[^\p{L}\p{M}]*[\p{Script=Latin}\p{M}]/u;

interface Look {
  sort: Sort;
  digits: number;
  startsWord: boolean;
  startsWithLetter: boolean;
  endsWithLetter: boolean;
}

function lookAt(piece: string): Look {
  const digits = piece.replace(/\D/g, "").length;
  const sort: Sort = digits
    ? "digits"
    : INDIC.test(piece)
      ? "indic"
      : CJK.test(piece)
        ? "cjk"
        : LATIN.test(piece)
          ? "word"
          : LETTER.test(piece)
            ? "otherScript"
            : /^\s+$/.test(piece)
              ? "space"
              : "sign";
  const characters = [...piece];
  return { sort, digits, startsWord: /^\s/.test(piece), startsWithLetter: LETTER.test(characters[0] ?? ""), endsWithLetter: LETTER.test(characters.at(-1) ?? "") };
}

/** How many bytes a character needs in UTF-8. Half of a pair on its own is sent as the replacement character, which needs three. */
const bytesOf = (code: number) => (code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4);

/**
 * Turns the ids of a tokenizer into places in the text. A token is a run of bytes, not of characters:
 * an emoji can be spread over three tokens, and one token can end inside a character and begin the next.
 */
export function cut(text: string, ids: ArrayLike<number>, pieceOf: (id: number) => Piece): Weighing {
  const count = ids.length;
  const starts = new Uint32Array(count);
  const ends = new Uint32Array(count);
  const kinds = new Uint8Array(count);
  const mix: Mix = { word: 0, digits: 0, sign: 0, space: 0, indic: 0, cjk: 0, otherScript: 0, part: 0 };
  const looks = new Map<number, Look>();
  /** The next character, and how many of its bytes earlier tokens have taken. */
  let at = 0;
  let taken = 0;
  let afterLetter = false;

  for (let i = 0; i < count; i++) {
    const piece = pieceOf(ids[i]);
    starts[i] = at;
    if (typeof piece === "string") {
      let look = looks.get(ids[i]);
      if (!look) looks.set(ids[i], (look = lookAt(piece)));
      at += piece.length;
      ends[i] = at;
      mix[look.sort] += look.sort === "digits" ? look.digits : 1;
      let kind: Kind = KIND.word;
      if (look.sort === "digits") kind = KIND.digits;
      else if (look.sort === "sign" || look.sort === "space") kind = KIND.sign;
      else if (afterLetter && look.startsWithLetter && !look.startsWord) kind = KIND.cut;
      kinds[i] = kind;
      afterLetter = look.endsWithLetter;
      continue;
    }
    for (let left = piece.length; left > 0 && at < text.length; ) {
      const code = text.codePointAt(at) as number;
      const need = bytesOf(code) - taken;
      if (left < need) {
        taken += left;
        break;
      }
      left -= need;
      at += code > 0xffff ? 2 : 1;
      taken = 0;
    }
    ends[i] = taken ? at + ((text.codePointAt(at) as number) > 0xffff ? 2 : 1) : at;
    kinds[i] = KIND.part;
    mix.part++;
    afterLetter = false;
  }

  let characters = 0;
  for (let i = 0; i < text.length; i++, characters++) if ((text.codePointAt(i) as number) > 0xffff) i++;
  let words = 0;
  for (const run = /\S+/g; run.exec(text); ) words++;
  return { count, ids: Uint32Array.from(ids), starts, ends, kinds, mix, characters, words };
}

/** Which part of a character a token holds: "2 of 3". Null for tokens that are whole. */
export function partOf({ starts, kinds, count }: Weighing, index: number): { part: number; parts: number } | null {
  if (kinds[index] !== KIND.part) return null;
  let first = index;
  let last = index;
  while (first > 0 && kinds[first - 1] === KIND.part && starts[first - 1] === starts[index]) first--;
  while (last < count - 1 && kinds[last + 1] === KIND.part && starts[last + 1] === starts[index]) last++;
  // A byte token that covers whole characters is complete, for example a text direction mark.
  return first === last ? null : { part: index - first + 1, parts: last - first + 1 };
}
