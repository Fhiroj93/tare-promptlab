"use client";

import { useMemo, useState } from "react";
import { Copy } from "@/components/controls";
import { Paper } from "@/components/paper/paper";
import { samples } from "@/data/samples";
import { review, RULES } from "@/lib/review/review";
import { applyFix, type Fix, type Note } from "@/lib/review/types";
import { changeOrder, useOrder } from "@/lib/shop/order";
import { useWeighing } from "@/lib/tokens/use-weighing";
import { useCalmText } from "@/lib/use-settled";
import { Notes } from "./notes";
import { RewritePanel } from "./rewrite-panel";
import { Weights } from "./weights";

function verdict(score: number | null, notes: readonly Note[]): string {
  if (score === null) return "";
  if (!notes.length) return "Nothing to fix. A short prompt can be a complete one.";
  if (score >= 90) return "In good shape. Look at the notes if you like.";
  if (score >= 70) return "Close. The notes show what is still open.";
  return "The model has to guess a lot here. Start with the first note.";
}

export function Improve() {
  const { text } = useOrder();
  const reading = useWeighing(text);
  const late = useCalmText(text);
  const { notes, score, kept, strengths } = useMemo(() => review(late), [late]);
  const [open, setOpen] = useState<string | null>(null);
  const [select, setSelect] = useState<{ start: number; end: number } | null>(null);
  const [past, setPast] = useState<string[]>([]);
  const marks = useMemo(() => (late === text ? notes.map(({ id, start, end }) => ({ id, start, end, isOpen: id === open })) : []), [late, text, notes, open]);

  function change(next: string) {
    setPast((all) => [...all.slice(-29), text]);
    changeOrder({ text: next });
  }

  function take(note: Note, fix: Fix) {
    if (!fix.edits.length) return setSelect({ start: note.start, end: note.end });
    const { text: next, start, end } = applyFix(text, fix);
    change(next);
    // Only blanks need the keyboard. Everything else is done, and the page should not jump.
    if (next.slice(start, end).startsWith("[")) requestAnimationFrame(() => setSelect({ start, end }));
  }

  return (
    <main className="improve">
      <div className="improve-head">
        <h1>Say more with less.</h1>
        <p>The prompt optimizer reads along while you type. {RULES} rules run in this browser, and every note comes with a fix.</p>
      </div>
      <div className="improve-score">
        <p className="score">
          <b>{score ?? "?"}</b> <span>{score === null ? "no score" : "of 100"}</span>
        </p>
        <Weights kept={kept} score={score} />
      </div>
      <div className="improve-text">
        <Paper
          label="Your prompt"
          value={text}
          onChange={(next) => changeOrder({ text: next })}
          reading={reading}
          marks={marks}
          select={select}
          onPlace={(at) => setOpen(notes.find((note) => at >= note.start && at <= note.end)?.id ?? null)}
          placeholder="Write or paste your prompt here"
        />
        <div className="row">
          <Copy text={text} isMain />
          <button
            type="button"
            className="plate"
            disabled={!past.length}
            onClick={() => {
              changeOrder({ text: past[past.length - 1] });
              setPast(past.slice(0, -1));
            }}
          >
            Undo
          </button>
          <button type="button" className="plate" onClick={() => change(samples[1].text)} disabled={text === samples[1].text}>
            Show a messy sample
          </button>
        </div>
      </div>
      <div className="improve-notes" aria-live="polite">
        <h2>{notes.length ? (notes.length === 1 ? "One note" : `${notes.length} notes`) : text.trim() ? "No notes" : "Nothing to read yet"}</h2>
        {score === null && text.trim() ? <p>The rules for wording know only English. For this text we looked for hidden characters, secrets, long codes and empty space.</p> : <p>{verdict(score, notes)}</p>}
        {strengths.length > 0 && <p>Already in there: {strengths.join(", ")}.</p>}
        <Notes notes={notes} open={open} onOpen={setOpen} onTake={take} />
      </div>
      <RewritePanel text={text} notes={notes} onTake={change} />
    </main>
  );
}
