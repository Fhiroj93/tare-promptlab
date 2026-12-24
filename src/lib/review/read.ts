/** Takes a prompt apart, so that the rules know what is an instruction and what is pasted material. */

export interface Span {
  start: number;
  end: number;
  text: string;
}

export interface Prompt {
  text: string;
  /** Same length as the text, with quotes, code and pasted material blanked out. Rules about wording look only here. */
  own: string;
  /** Sentences of the visitor's own words. */
  sentences: Span[];
  /** Sentences that ask for something. */
  tasks: Span[];
  /** Pasted material that is marked with tags, quotes or fences. */
  marked: Span[];
  /** Text right after a request such as "Translate to French:". */
  inline: Span | null;
  /** Long paragraphs after the request that nothing separates from it. */
  loose: Span | null;
  isQuestion: boolean;
  /** Describes a role and rules for many answers, not one request. */
  isSystem: boolean;
  isEnglish: boolean;
}

const VERBS =
  "write|draft|create|make|generate|explain|summari[sz]e|translate|rewrite|rephrase|paraphrase|improve|fix|list|compare|classify|categori[sz]e|label|tag|extract|convert|find|suggest|give|describe|analy[sz]e|review|plan|design|build|answer|help|tell|show|calculate|compute|solve|turn|sort|rank|identify|outline|prepare|check|correct|edit|proofread|shorten|simplify|propose|recommend|estimate|count|reply|respond|draw|name|define|teach|code|implement|debug|refactor|test|document|brainstorm|come up|pick|choose|decide|remind|quiz|continue|complete|finish|format|schedule|research|invent|compose|prove|evaluate|predict|split|merge|combine|group|organi[sz]e|return|use|expand|judge|score|rate|imagine|play|ask|act on|look";

/** A request: "Write …", "Please write …", "I want you to write …", "Can you write …". */
const ASKS = new RegExp(
  `^(?:[-*•\\d.)\\s]*)(?:(?:hi|hello|hey|ok|okay|also|then|and|next|first|second|finally|now|so|please|kindly|just)[\\s,!.]+)*(?:(?:can|could|would|will) you (?:please |kindly |also )?|i (?:really )?(?:want|need|would like|'d like)(?: you)? to |(?:let's|help me (?:to )?|your (?:task|job) is to |you (?:should|must|will) ))?(?:${VERBS})\\b`,
  "i",
);
const WANTS = /\b(?:i (?:really )?(?:need|want|would like|am looking for|'m looking for)|give me|your (?:task|job) is|help me|can you|could you)\b/i;
const QUESTION_WORDS = /^(?:who|what|when|where|why|how|which|whose|is|are|was|were|can|could|should|do|does|did|will|would|has|have)\b/i;

/** Some of the most common words. Enough to tell English from other languages with Latin letters. */
const ENGLISH = new Set(
  "the a an and or of to in on for with is are was be this that it my your our me you i we as at by from not no do does what why how when where which who can could should would will please write make give tell explain translate summarize summarise list create if then than into about answer use only never always all each one two three have has".split(" "),
);

export function looksEnglish(text: string): boolean {
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  if (!letters) return false;
  // One or two plain words are not enough to tell. The only thing we would say about them is true in any language.
  if (/^[\x20-\x7e\s]+$/.test(text) && text.trim().split(/\s+/).length < 3) return true;
  const latin = text.match(/\p{Script=Latin}/gu)?.length ?? 0;
  const words = text.toLowerCase().match(/[a-z']+/g)?.slice(0, 400) ?? [];
  const common = words.filter((word) => ENGLISH.has(word)).length;
  const isKnown = new RegExp(`^\\s*(?:${VERBS})\\b`, "i").test(text);
  return latin / letters > 0.55 && (common / Math.max(1, words.length) > 0.16 || isKnown);
}

function spans(text: string, pattern: RegExp): Span[] {
  return [...text.matchAll(pattern)].map((match) => ({ start: match.index, end: match.index + match[0].length, text: match[0] }));
}

/** Stands where pasted text was. It is not a space, because patterns that look for spaces get slow on long runs of them. */
const OUT = "\u0001";

const blank = (text: string, { start, end }: Pick<Span, "start" | "end">) => text.slice(0, start) + OUT.repeat(end - start) + text.slice(end);

/** Everything between <name> and </name>. Written as a loop, because a pattern would take ages on thousands of tags that never close. */
function tagged(text: string): Span[] {
  const found: Span[] = [];
  const neverClosed = new Set<string>();
  const opening = /<([a-z][\w-]*)>/gi;
  for (let match = opening.exec(text); match; match = opening.exec(text)) {
    if (neverClosed.has(match[1])) continue;
    const close = text.indexOf(`</${match[1]}>`, opening.lastIndex);
    if (close < 0) {
      neverClosed.add(match[1]);
      continue;
    }
    const end = close + match[1].length + 3;
    // "Correct the text in <text>": the request names the tag first. The material starts at the last one before the end.
    const start = Math.max(match.index, text.lastIndexOf(`<${match[1]}>`, close));
    found.push({ start, end, text: text.slice(start, end) });
    opening.lastIndex = end;
  }
  return found;
}

/** "Translate to French: …": what follows the colon is not addressed to the model. */
function inlineMaterial(text: string, own: string): Span | null {
  const match = /^[^\n:]{0,80}\b(?:translate|fix|correct|proofread|rewrite|rephrase|paraphrase|simplify|shorten|classify|label|summari[sz]e)\b[^\n:]{0,80}:[ \t]*(?=\S.{7})/im.exec(own);
  if (!match) return null;
  const start = match.index + match[0].length;
  const stop = own.indexOf("\n\n", start);
  const end = stop < 0 ? own.length : stop;
  return { start, end, text: text.slice(start, end) };
}

/** A sentence ends at . ! ? before a space, or at the end of a line. */
export function sentencesOf(text: string): Span[] {
  const found: Span[] = [];
  for (const { start, text: raw } of spans(text, /[^\n\u0001]+?(?:[.!?…]+(?=[\s\u0001]|$)|(?=[\n\u0001]|$))/g)) {
    const lead = raw.length - raw.trimStart().length;
    const trimmed = raw.trim();
    if (/[\p{L}\p{N}]/u.test(trimmed)) found.push({ start: start + lead, end: start + lead + trimmed.length, text: trimmed });
  }
  return found;
}

/** After "…:" or in later paragraphs, a long run of text without a request is material that someone pasted. */
function looseMaterial(text: string, own: string): Span | null {
  const paragraphs = spans(own, /[^\n](?:[^\n]|\n(?!\s*\n))*/g).filter((part) => part.text.replaceAll(OUT, "").trim());
  if (paragraphs.length < 2) return null;
  const at = paragraphs.findIndex((part, i) => i > 0 && part.text.trim().length > 160 && !/^\s*(?:[-*•#]|\d+[.)])/.test(part.text) && !ASKS.test(part.text.trim()) && !/^\s*(?:you |your |always|never|if |do not|don't|when )/i.test(part.text));
  if (at < 1) return null;
  const announced = /(?::|\b(?:below|following|this|these)\b[^.\n]*[.:]?)\s*$/i.test(paragraphs[at - 1].text.trim()) || /\b(?:below|following)\b/i.test(own.slice(0, paragraphs[at].start));
  if (!announced) return null;
  // The material goes on until a paragraph that asks for something again.
  let last = at;
  while (last + 1 < paragraphs.length && !ASKS.test(paragraphs[last + 1].text.trim())) last++;
  const [start, end] = [paragraphs[at].start, paragraphs[last].end];
  return { start, end, text: text.slice(start, end) };
}

export function readPrompt(text: string): Prompt {
  const marked = [
    ...spans(text, /```[\s\S]*?(?:```|$)/g),
    ...tagged(text),
    ...spans(text, /"""[\s\S]*?(?:"""|$)/g),
    ...spans(text, /["“][^"“”\n]{12,}["”]/g),
  ];
  let own = marked.reduce(blank, text).replace(/\s{40,}/g, (run) => OUT.repeat(run.length));
  const loose = looseMaterial(text, own);
  if (loose) own = blank(own, loose);
  const inline = inlineMaterial(text, own);
  if (inline) own = blank(own, inline);
  const words = own.replaceAll(OUT, " ");
  const isEnglish = looksEnglish(words.trim() ? words : text);
  const sentences = sentencesOf(own);
  // "You are an engineer. Explain threads." is one request with a role. A role with rules, or without a request, is a system prompt.
  const ROLE = /^\s*(?:#+ .*\n+)?\s*(?:(?:please |i want you to |you will )?act(?:ing)? as|you are|you're|your role is)\b/i;
  const tasks = sentences.filter((sentence) => !ROLE.test(sentence.text) && (ASKS.test(sentence.text) || WANTS.test(sentence.text)));
  const rules = own.match(/^\s*[-*•\d.)]*\s*(?:always|never|if |do not|don't|- )/gim)?.length ?? 0;
  const isSystem = rules >= 3 || (ROLE.test(own) && (!tasks.length || rules >= 2));
  const isQuestion = sentences.some((sentence) => sentence.text.endsWith("?") || QUESTION_WORDS.test(sentence.text));
  return { text, own, sentences, tasks, marked, inline, loose, isQuestion, isSystem, isEnglish };
}
