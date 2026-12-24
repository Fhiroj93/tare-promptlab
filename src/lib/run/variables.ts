/** {{variables}} in a prompt: the places that change from one run to the next. */
const PLACE = /\{\{\s{0,9}([^{}\n]{1,60}?)\s{0,9}\}\}/g;

export function variablesOf(...texts: string[]): string[] {
  return [...new Set(texts.flatMap((text) => [...text.matchAll(PLACE)].map((match) => match[1])))];
}

/** Puts the values in. A value is plain text: braces inside it are not filled again. Places without a value stay. */
export const fill = (text: string, values: Readonly<Record<string, string>>) => text.replace(PLACE, (place, name: string) => values[name] || place);
