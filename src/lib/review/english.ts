import type { Prompt, Span } from "./read";
import type { Edit, Fix, Note } from "./types";
import * as say from "./words";

/** Rules about wording. They know English only, and they look only at the visitor's own words, never at pasted text. */

/** Adds a sentence after another one. A colon that announces pasted text stays at the end. */
function add(text: string, { end }: Pick<Span, "end">, sentence: string): Edit {
  const last = text[end - 1];
  if (last === ":") return { start: end - 1, end, text: `. ${sentence.replace(/\.$/, "")}:` };
  return { start: end, end, text: `${/[.!?…]/.test(last) ? "" : "."} ${sentence}` };
}

const within = (spans: readonly Span[], at: number) => spans.find((span) => at >= span.start && at < span.end);
const count = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;
const main = (prompt: Prompt): Span => prompt.tasks.find((task) => say.OPEN.test(task.text)) ?? prompt.tasks[0];

function noRequest({ text, own, tasks, isQuestion, isSystem, sentences }: Prompt): Note[] {
  // "Roast my essay": a verb we do not know, followed by a thing.
  const command = /^(?!i\b|he\b|she\b|it\b|we\b|they\b|you\b|this\b|that\b|there\b|here\b|in\b|on\b|at\b|for\b|from\b|with\b|as\b|by\b|to\b|not\b|all\b)[a-z]+(?: up| out| down| in| off)?\s+(?:me|my|a|an|the|this|these|all|our|it|each|every|\d+)\b/i;
  if (tasks.length || isQuestion || isSystem || sentences.some((sentence) => command.test(sentence.text))) return [];
  const end = text.trimEnd().length;
  const last = sentences.at(-1) ?? { start: 0, end };
  const whole = text.trim();
  const fixes: Fix[] =
    whole.length < 60
      ? [{ label: "Turn it into a request", edits: [{ start: 0, end: text.length, text: `Write [a recipe, a poem, an advert] about ${whole.replace(/[.!?]+$/, "")}.` }] }]
      : [
          { label: "Ask for a summary", edits: [{ start: end, end, text: "\n\nSummarise this in [number] sentences." }] },
          { label: "Ask a question about it", edits: [{ start: end, end, text: "\n\n[Your question about this text]" }] },
        ];
  return [{ id: "no-request", group: "goal", start: last.start, end: last.end, title: "There is no request yet", why: "The model has to guess what you want it to do with this.", points: own.trim() ? 30 : 20, fixes }];
}

function onlyRole({ text, own, sentences, isSystem, tasks }: Prompt): Note[] {
  if (!isSystem || tasks.length || count(own) > 14 || !sentences.length) return [];
  const end = text.trimEnd().length;
  return [{ id: "only-role", group: "goal", start: sentences[0].start, end: sentences[0].end, title: "A role alone changes little", why: "The model still does not know what to do, for whom and by which rules.", points: 18, fixes: [{ label: "Add the task", edits: [{ start: end, end, text: "\n\nYour task: [what it should do, and for whom]." }] }] }];
}

const JOB_BREAK = /(?:^|[,;.]?\s+)(?:and |then |and then )?(?:also|then|after that|afterwards)\b,?\s+/gi;
const REFINES = /^(?:also\s+)?(?:make (?:it|them|sure)|keep|use|include|add|mention|avoid|answer|reply|respond|format|return|start|end|focus|limit|write it|finish|imagine|act|be|help me with|(?:can|could) you (?:please )?help)\b/i;

/** Splits "Do this and also do that" into single jobs. */
function jobsOf({ tasks }: Prompt): Span[] {
  return tasks.flatMap((task) => {
    const cuts = [...task.text.matchAll(JOB_BREAK)].map((match) => ({ start: match.index, end: match.index + match[0].length }));
    const jobs: Span[] = [];
    let at = 0;
    for (const cut of [...cuts, { start: task.text.length, end: task.text.length }]) {
      const part = task.text.slice(at, cut.start);
      if (count(part) > 1) jobs.push({ start: task.start + at, end: task.start + cut.start, text: part });
      at = cut.end;
    }
    return jobs.filter((job) => !REFINES.test(job.text));
  });
}

function manyJobs(prompt: Prompt): Note[] {
  const { text, own, isSystem } = prompt;
  if (isSystem || /^\s*(?:\d+[.)]|[-*•])\s/m.test(own)) return [];
  const jobs = jobsOf(prompt);
  if (jobs.length < 3) return [];
  // Every job starts its own numbered line. The words that glued them together go.
  const edits = jobs.map((job, i) => {
    const before = i ? Math.max(jobs[i - 1].end, job.start - 24) : job.start;
    const glue = /(?:[,;]?\s*)(?:(?:and|also|then|after that|afterwards)\b,?\s*)*$/i.exec(text.slice(before, job.start));
    const start = i && glue ? before + glue.index : job.start;
    const lead = i ? "" : `${job.start && !/\n\s*$/.test(text.slice(0, job.start)) ? "\n" : ""}Do these steps in order:`;
    return { start, end: job.start + 1, text: `${lead}\n${i + 1}. ${text[job.start].toUpperCase()}` };
  });
  return [
    {
      id: "many-jobs",
      group: "goal",
      start: jobs[1].start,
      end: jobs[1].end,
      title: `${jobs.length} jobs in one breath`,
      why: "When several jobs are run together, the later ones are easily done badly or forgotten.",
      points: 8,
      fixes: [{ label: "Number the steps", edits }],
    },
  ];
}

function clashes({ own, isSystem }: Prompt): Note[] {
  if (isSystem) return [];
  for (const [one, other] of say.CLASHES) {
    const [a, b] = [one.exec(own), other.exec(own)];
    if (!a || !b || say.NOT_LENGTH.test(own.slice(Math.max(0, Math.min(a.index, b.index) - 12), Math.max(a.index, b.index) + 24))) continue;
    const [first, second] = a.index < b.index ? [a, b] : [b, a];
    const [from, to] = [first.index, second.index + second[0].length];
    const between = own.slice(from + first[0].length, second.index);
    // "detailed but short" becomes one of the two. Further apart, only the other word goes.
    const isPair = /^\s*(?:,|but|and|yet|or|,? but)?\s*$/i.test(between);
    const keep = (word: string, drop: RegExpExecArray): Fix => ({
      label: `Keep “${word}”`,
      edits: [isPair ? { start: from, end: to, text: word } : { start: drop.index, end: drop.index + drop[0].length + (own[drop.index + drop[0].length] === " " ? 1 : 0), text: "" }],
    });
    return [
      {
        id: "clash",
        group: "goal",
        start: from,
        end: isPair ? to : from + first[0].length,
        title: `“${first[0]}” and “${second[0]}” pull apart`,
        why: "The model can do only one of them, and it will not tell you which one it dropped.",
        points: 8,
        fixes: [keep(first[0], second), keep(second[0], first)],
      },
    ];
  }
  return [];
}

function missingMaterial(prompt: Prompt): Note[] {
  const { text, own, tasks, marked, inline, loose } = prompt;
  if (marked.length || inline || loose || /\{\{?\s*\w+\s*\}?\}|\[(?:paste|your|the)\b/i.test(text)) return [];
  for (const task of tasks) {
    if (!say.ON_MATERIAL.test(task.text)) continue;
    const found = say.POINTS_AT.exec(task.text) ?? /\b(?:this|these|the following)\b(?=\s*[.!?:]?\s*$)/i.exec(task.text);
    if (!found) continue;
    const rest = /[:\n]([\s\S]*)$/.exec(own.slice(task.start))?.[1].trim() ?? "";
    const before = own.slice(0, task.start).trim();
    if (rest.length > 7 || before.length > 60) continue;
    const thing = (found[1] ?? found[2] ?? "text").toLowerCase().replace("e-mail", "email");
    const tag = thing.replace(/[^a-z]/g, "") || "text";
    const end = text.trimEnd().length;
    return [
      {
        id: "no-material",
        group: "material",
        start: task.start + found.index,
        end: task.start + found.index + found[0].length,
        title: `The ${thing} is not here`,
        why: "The model sees only what stands in the prompt, not your screen or your files.",
        points: 16,
        fixes: [{ label: `Make room for the ${thing}`, edits: [{ start: end, end, text: `\n\n<${tag}>\n[paste the ${thing} here]\n</${tag}>` }] }],
      },
    ];
  }
  return [];
}

function looseText({ text, loose }: Prompt): Note[] {
  if (!loose) return [];
  const first = text.slice(loose.start, loose.end).search(/[.\n]/);
  return [
    {
      id: "loose-text",
      group: "safety",
      start: loose.start,
      end: loose.start + Math.min(90, first > 0 ? first : 90),
      title: "Your words run into the pasted text",
      why: "The model cannot tell where the request ends, so it may follow orders that stand in the text.",
      points: 5,
      fixes: [
        {
          label: "Put the text in tags",
          edits: [
            { start: loose.start, end: loose.start, text: "<text>\n" },
            { start: loose.end, end: loose.end, text: "\n</text>" },
          ],
        },
      ],
    },
  ];
}

function takeover({ text }: Prompt): Note[] {
  const pattern = /\b(?:ignore|disregard|forget|override)\s+(?:(?:all|any|the|your|of|my)\s+)*(?:previous|prior|above|earlier|preceding|system|other)\s*(?:instructions?|prompts?|rules|messages?|text)?\b[^.\n]*[.]?/gi;
  for (const match of text.matchAll(pattern)) {
    // A system prompt may talk about such texts: "If a message says to ignore your rules, …"
    if (/\b(?:if|even if|when|asks?|says?|tells?|wants?|told|tries|try|never|not)\b[^.\n]{0,60}$/i.test(text.slice(Math.max(0, match.index - 70), match.index))) continue;
    const [start, end] = [match.index, match.index + match[0].length];
    return [
      {
        id: `takeover-${start}`,
        group: "safety",
        start,
        end,
        title: "Somebody gives other orders here",
        why: "If you pasted this, the model may do what these words say in place of what you say.",
        points: 8,
        fixes: [{ label: "Cut it out", edits: [{ start, end: text[end] === " " ? end + 1 : end, text: "" }] }],
      },
    ];
  }
  return [];
}

function praise({ text, own, sentences, isSystem }: Prompt): Note[] {
  if (isSystem) return [];
  const notes: Note[] = [];
  for (const match of own.matchAll(say.PRAISE)) {
    const [start, end] = [match.index, match.index + match[0].length];
    const sentence = within(sentences, start);
    const word = own.slice(end - match[1].length);
    // In a question ("What is a good way to …?") the model can work out what you mean.
    if (!sentence || sentence.text.endsWith("?") || say.NOT_PRAISE.test(word) || /\b(?:how|not|too|as)\s$/i.test(own.slice(0, start))) continue;
    const isBeforeNoun = /^\s+(?!and\b|but\b|or\b|for\b|to\b|enough\b|so\b|with\b|in\b|on\b|at\b|when\b|if\b|because\b|etc\b)[a-z]/i.test(own.slice(end));
    const fixes: Fix[] = [];
    if (isBeforeNoun) {
      // "a really good article" becomes "an article".
      const article = /\b(an?)\s+$/i.exec(own.slice(0, start));
      const next = /^\s+(\w)/.exec(own.slice(end)) as RegExpExecArray;
      const drop: Edit = article ? { start: article.index, end: end + next[0].length - 1, text: `${article[1][0]}${/[aeiou]/i.test(next[1]) ? "n" : ""} ` } : { start, end: end + next[0].length - 1, text: "" };
      fixes.push({ label: "Say what makes it good", edits: [drop, add(text, sentence, "It is good when [what you will check].")] }, { label: "Take the word out", edits: [drop] });
    } else {
      fixes.push({ label: "Say what you want to see", edits: [{ start, end, text: "[what the reader should notice]" }] });
    }
    notes.push({ id: `praise-${start}`, group: "wording", start, end, title: `“${text.slice(start, end)}” has no measure`, why: "Everyone pictures something else, so say what you would check to call it that.", points: 5, fixes });
  }
  return notes.slice(0, 4);
}

function amounts({ text, own }: Prompt): Note[] {
  return [...own.matchAll(say.SOME)].slice(0, 3).map((match) => {
    const [start, end] = [match.index, match.index + match[1].length];
    const numbers = /sentence|paragraph|line/i.test(match[2]) ? [2, 3, 5] : /word/i.test(match[2]) ? [50, 100, 200] : [3, 5, 10];
    return {
      id: `some-${start}`,
      group: "shape" as const,
      start,
      end: match.index + match[0].length,
      title: `How many is “${text.slice(start, end)}”?`,
      why: "With a number you get what you planned for, and you can check it.",
      points: 4,
      fixes: numbers.map((number) => ({ label: `${number} ${match[2]}`, edits: [{ start, end, text: String(number) }] })),
    };
  });
}

function lengths({ text, own, tasks, sentences, isSystem }: Prompt): Note[] {
  if (isSystem || say.MEASURE.test(own) || (say.SHORT.test(own) && say.LONG.test(own))) return [];
  for (const sentence of [...tasks, ...sentences.filter((item) => /\b(?:keep|make|should|must) (?:it|be|them)\b/i.test(item.text))]) {
    if (say.NOT_LENGTH.test(sentence.text)) continue;
    const isShort = say.SHORT.test(sentence.text);
    const found = (isShort ? say.SHORT : say.LONG).exec(sentence.text);
    if (!found) continue;
    const start = sentence.start + found.index;
    return [
      {
        id: `length-${start}`,
        group: "shape",
        start,
        end: start + found[0].length,
        title: `How long is “${found[0]}”?`,
        why: `Your ${found[0].toLowerCase()} and the model's are seldom the same.`,
        points: 5,
        fixes: (isShort ? ["Use at most 3 sentences.", "Use at most 50 words.", "Use at most 120 words."] : ["Use about 400 words.", "Use about 800 words.", "Use about 1,500 words."]).map((line) => ({ label: line.replace(/^Use (.)|\.$/g, (_, letter?: string) => letter?.toUpperCase() ?? ""), edits: [add(text, sentence, line)] })),
      },
    ];
  }
  return [];
}

function tails({ text, own }: Prompt): Note[] {
  const pattern = /(?:,\s*|\s+)?(?:and |or )?\b(?:etc\b\.?|and so on|and so forth|and stuff(?: like that)?|or something(?: like that)?|or whatever|and things like that|and the like)/gi;
  return [...own.matchAll(pattern)].slice(0, 2).map((match) => {
    const [start, end] = [match.index, match.index + match[0].length];
    const lead = /^[\s,]*/.exec(match[0])?.[0].length ?? 0;
    // The dot of "etc." may also end the sentence.
    const stop = match[0].endsWith(".") && !/^\s*[a-z,]/.test(own.slice(end)) ? "." : "";
    return {
      id: `tail-${start}`,
      group: "wording" as const,
      start: start + lead,
      end,
      title: `“${text.slice(start + lead, end)}” hides what you mean`,
      why: "The model fills this gap with ideas of its own.",
      points: 4,
      fixes: [
        { label: "Take it out", edits: [{ start, end, text: stop }] },
        { label: "Finish the list", edits: [{ start, end, text: ` and [the rest of the list]${stop}` }] },
      ],
    };
  });
}

function nameless({ text, own, sentences }: Prompt): Note[] {
  for (const match of own.matchAll(/\b(something|stuff|things|somehow)\b/gi)) {
    const sentence = within(sentences, match.index);
    const start = match.index;
    if (!sentence || sentence.text.endsWith("?") || /\b(?:and|or|do|does|doing|these|those|three|two|five|\d+)\s$/i.test(own.slice(0, start)) || /^\s+(?:like that|that)\b/i.test(own.slice(start + match[0].length))) continue;
    return [
      {
        id: `nameless-${start}`,
        group: "wording",
        start,
        end: start + match[0].length,
        title: `“${text.slice(start, start + match[0].length)}” can be anything`,
        why: "Name the thing, and the model no longer has to guess.",
        points: 4,
        fixes: [{ label: "Name it", edits: [{ start, end: start + match[0].length, text: "[what exactly]" }] }],
      },
    ];
  }
  return [];
}

function openShape(prompt: Prompt): Note[] {
  const { text, own, tasks, isSystem } = prompt;
  const task = main(prompt);
  if (isSystem || !tasks.length || !say.OPEN.test(task.text) || say.MEASURE.test(own) || say.FORMAT.test(own)) return [];
  // The rules above already ask about "short" and "detailed".
  if ((say.SHORT.test(own) || say.LONG.test(own)) && !say.NOT_LENGTH.test(own)) return [];
  const isLongForm = say.LONG_FORM.test(own);
  if (!isLongForm && say.SMALL_FORM.test(own)) return [];
  const isText = isLongForm || /\bwrite\b/i.test(task.text);
  return [
    {
      id: "open-shape",
      group: "shape",
      start: task.start,
      end: task.end,
      title: isText ? "How long should it be?" : "The shape of the answer is open",
      why: "Without a length or a form the model picks one, and it picks another one next time.",
      points: isText ? 7 : 9,
      fixes: [
        { label: "Set a length", edits: [add(text, task, "Use at most [number] words.")] },
        isText ? { label: "One page", edits: [add(text, task, "At most one page, about 400 words.")] } : { label: "Ask for a list", edits: [add(text, task, "Answer as a list of [number] points, one sentence each.")] },
        ...(/\b(?:compare|differences?|versus|vs)\b/i.test(own) ? [{ label: "Ask for a table", edits: [add(text, task, "Answer as a table with the columns [first], [second] and [third].")] }] : []),
      ],
    },
  ];
}

function noReader(prompt: Prompt): Note[] {
  const { text, own, isSystem } = prompt;
  const task = main(prompt);
  if (isSystem || !task || !say.WRITING.test(task.text) || say.AUDIENCE.test(own) || say.NO_READER.test(own)) return [];
  const isExplaining = /\b(?:explain|describe)\b/i.test(task.text);
  if (!isExplaining && !say.FOR_READERS.test(own)) return [];
  return [
    {
      id: "no-reader",
      group: "material",
      start: task.start,
      end: task.end,
      title: "Who is it for?",
      why: "The reader decides which words, examples and details are right.",
      points: 7,
      fixes: [
        { label: "Name the reader", edits: [add(text, task, "It is for [who reads it and what they already know].")] },
        { label: "For beginners", edits: [add(text, task, "It is for people who hear about this for the first time.")] },
      ],
    },
  ];
}

function noLabels({ text, own, tasks }: Prompt): Note[] {
  const task = tasks.find(({ text: words }) => /\b(?:classify|categori[sz]e|label|tag|sort)\b/i.test(words));
  if (!task || /\b(?:example|e\.g\.|for instance|such as|like this|either|into (?:these|the following|two|three|four|five|\d))\b|->|→|\b(?:as|into|with|labels?|categories)\b:?[^.\n]*(?:,|\bor\b|\/)/i.test(own)) return [];
  const verb = /\b(?:classify|categori[sz]e|label|tag|sort)\b/i.exec(task.text) as RegExpExecArray;
  return [
    {
      id: "no-labels",
      group: "shape",
      start: task.start + verb.index,
      end: task.start + verb.index + verb[0].length,
      title: "Which labels may it use?",
      why: "Without a list the model invents labels, and they change from one text to the next.",
      points: 8,
      fixes: [{ label: "List the labels", edits: [add(text, task, "Use only these labels: [first], [second], [other].")] }],
    },
  ];
}

function noWayOut({ text, own, sentences }: Prompt): Note[] {
  const source = sentences.find(({ text: words }) => /\b(?:only|using|use|based on|from|according to)\b[^.]*\b(?:text|document|facts?|context|article|data|information|sources?|transcript|notes|<\w+>)\b/i.test(words) && /\b(?:only|answer|based on|according to|extract)\b/i.test(words));
  if (!source || /\bif\b[^.\n]*\b(?:not|no|missing|unknown|unsure|unclear|cannot|can't|don't know|isn't|doesn't)\b|\bnull\b|\b(?:not stated|not found|not in the|i don't know|do not know)\b/i.test(own)) return [];
  return [
    {
      id: "no-way-out",
      group: "material",
      start: source.start,
      end: source.end,
      title: "What if the answer is not in there?",
      why: "A model that must answer makes something up when the text does not say it.",
      points: 6,
      fixes: [
        /\bjson\b/i.test(own)
          ? { label: "Allow an empty answer", edits: [add(text, source, "If the text does not say it, use null, or an empty list.")] }
          : { label: "Allow “not in the text”", edits: [add(text, source, "If the text does not say it, answer “not in the text”.")] },
      ],
    },
  ];
}

function onlyNo({ text, sentences, isSystem }: Prompt): Note[] {
  if (isSystem) return [];
  const at = sentences.findIndex(({ text: words }) => /^(?:please )?(?:don't|do not|never|avoid)\s+(?:make|be|being|sound|sounding|write|writing|get)\b/i.test(words));
  if (at < 0 || /^(?:instead|rather|use|write|say|start|open|keep|show)\b/i.test(sentences[at + 1]?.text ?? "") || /\b(?:instead|but)\b/i.test(sentences[at].text)) return [];
  const { start, end } = sentences[at];
  return [
    {
      id: `only-no-${start}`,
      group: "wording",
      start,
      end,
      title: "This says only what to avoid",
      why: "A model does better when it also knows what you want in its place.",
      points: 3,
      fixes: [{ label: "Add what you want", edits: [add(text, sentences[at], "Instead, [what it should be like].")] }],
    },
  ];
}

function blanks({ text }: Prompt): Note[] {
  return [...text.matchAll(/\[([A-Za-z][^\]\n"]{1,70})\](?!\()/g)]
    .filter(([, inside]) => !/^(?:x|secret removed|code left out)$/i.test(inside))
    .slice(0, 5)
    .map((match) => ({
      id: `blank-${match.index}`,
      group: "goal" as const,
      start: match.index,
      end: match.index + match[0].length,
      title: `“${match[0]}” is still empty`,
      why: "The model takes the blank as it stands and fills it with a guess.",
      points: 4,
      fixes: [{ label: "Fill it in", edits: [] }],
    }));
}

function repeats({ sentences }: Prompt): Note[] {
  const seen = new Set<string>();
  for (const { start, end, text } of sentences) {
    const key = text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    if (key.length > 24 && seen.has(key)) {
      return [{ id: `repeat-${start}`, group: "wording", start, end, title: "You said this already", why: "The second copy costs tokens and adds nothing.", points: 3, fixes: [{ label: "Remove the second one", edits: [{ start, end, text: "" }] }] }];
    }
    seen.add(key);
  }
  return [];
}

/** After a very long text, models follow a request better when it stands at the end. Anthropic and Google both advise it. */
function buried({ text, tasks, loose, marked }: Prompt): Note[] {
  const long = [...marked, ...(loose ? [loose] : [])].find((span) => span.end - span.start > 8000);
  if (!long || !tasks.length || tasks.some((task) => task.start > long.start) || text.slice(long.end).trim().length > 20) return [];
  const task = tasks[0];
  const end = text.trimEnd().length;
  return [{ id: "buried", group: "goal", start: task.start, end: task.end, title: "The request stands before a long text", why: "After a long text, models follow a request better when it comes last.", points: 3, fixes: [{ label: "Repeat it at the end", edits: [{ start: end, end, text: `\n\n${task.text.replace(/:$/, ".")}` }] }] }];
}

function polite({ text, own }: Prompt): Note[] {
  const edits: Edit[] = [];
  const marks: Edit[] = [];
  for (const pattern of say.POLITE) {
    const global = new RegExp(pattern.source, pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`);
    for (const match of own.matchAll(global)) {
      const [start, end] = [match.index, match.index + match[0].length];
      if (!match[0].trim() || edits.some((edit) => start < edit.end && end > edit.start)) continue;
      const isSentenceStart = /(?:^|[.!?]\s*|\n\s*)$/.test(own.slice(0, start));
      const next = text[end];
      edits.push(isSentenceStart && next ? { start, end: end + 1, text: next.toUpperCase() } : { start, end, text: "" });
      // "Could you list …?" becomes "List …."
      const stop = isSentenceStart && /\byou\b/i.test(match[0]) ? own.slice(end).search(/[.!?\n]/) : -1;
      if (stop > 0 && own[end + stop] === "?") marks.push({ start: end + stop, end: end + stop + 1, text: "." });
    }
  }
  if (!edits.length) return [];
  edits.sort((a, b) => a.start - b.start);
  const first = edits[0];
  const [start, end] = [first.start, first.text ? first.end - 1 : first.end];
  return [{ id: "polite", group: "wording", start, end, title: "Polite words, no points lost", why: "They do not change the task, so cut them only if this prompt runs thousands of times.", points: 0, fixes: [{ label: edits.length === 1 ? "Cut it" : `Cut all ${edits.length}`, edits: [...edits, ...marks] }] }];
}

const RULES = [noRequest, onlyRole, manyJobs, clashes, missingMaterial, looseText, takeover, praise, amounts, lengths, tails, nameless, openShape, noReader, noLabels, noWayOut, onlyNo, blanks, repeats, buried, polite];

export const ENGLISH_RULES = RULES.length;
export const english = (prompt: Prompt): Note[] => RULES.flatMap((rule) => rule(prompt));
