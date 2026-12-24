/** Names for characters nobody can see. */
const HIDDEN: Record<string, string> = {
  "\n": "↵",
  "\r": "␍",
  "\t": "⇥",
  "\u00a0": "⍽",
  "\u00ad": "soft hyphen",
  "\u200b": "zero space",
  "\u200c": "non-joiner",
  "\u200d": "joiner",
  "\u200e": "left mark",
  "\u200f": "right mark",
  "\u2060": "word joiner",
  "\ufeff": "byte mark",
  "\ufe0f": "emoji mark",
};

/** The same sign many times: "- x 80". */
function repeated(piece: string): string | null {
  const characters = [...piece];
  if (characters.length < 5 || characters.some((character) => character !== characters[0])) return null;
  const sign = characters[0] === " " ? "space" : (HIDDEN[characters[0]] ?? characters[0]);
  return `${sign} ×${characters.length}`;
}

/** What is written on a tile. Spaces and line breaks get a sign, long pieces are cut in the middle. */
export function onTile(piece: string, longest = 14): string {
  const many = repeated(piece);
  if (many) return many;
  let text = "";
  for (const character of piece) {
    const code = character.codePointAt(0) as number;
    // The space before a word belongs to the token. A dot shows it without making the tile look empty.
    if (character === " ") text += "·";
    else if (HIDDEN[character]) text += HIDDEN[character];
    else if (code < 32 || (code > 126 && code < 160) || (code >= 0xe0000 && code < 0xe0080)) text += `U+${code.toString(16).toUpperCase()}`;
    else text += character;
  }
  const characters = [...text];
  return characters.length > longest ? `${characters.slice(0, longest - 6).join("")}…${characters.slice(-5).join("")}` : text;
}
