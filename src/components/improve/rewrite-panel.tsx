"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Copy } from "@/components/controls";
import { roughWeight } from "@/lib/tokens/estimate";
import { useWeighing } from "@/lib/tokens/use-weighing";
import { diffWords } from "@/lib/text/word-diff";
import { openKeyDesk } from "@/lib/shop/key-desk";
import { shortName } from "@/lib/shop/names";
import { changeOrder } from "@/lib/shop/order";
import { useAsker } from "@/lib/shop/use-asker";
import type { Rewrite } from "@/lib/review/rewrite";
import type { Note } from "@/lib/review/types";
import { whole } from "@/lib/prices";

interface Props {
  text: string;
  notes: readonly Note[];
  onTake: (text: string) => void;
}

/** A second opinion: the visitor's own model rewrites the prompt, and every change is shown. */
export function RewritePanel({ text, notes, onTake }: Props) {
  const { session, asking, ask, stop, reset } = useAsker<Rewrite & { from: string }>();
  const by = session && shortName(session);

  function start() {
    if (!session || !by) return openKeyDesk();
    void ask(async (config, options) => {
      const { rewrite } = await import("@/lib/review/rewrite");
      return { ...(await rewrite(config, text, notes, by, options)), from: text };
    });
  }

  return (
    <section className="rewrite" aria-labelledby="rewrite-title">
      <h2 id="rewrite-title">Let a model rewrite it</h2>
      <p>{by ? `Your prompt goes to ${by} (${session.model}). You see every change before you take it.` : "This part needs your own key. The rules above work without one."}</p>
      <div className="row">
        <button type="button" className="plate is-main" onClick={start} disabled={asking.state === "busy" || !text.trim()}>
          {asking.state === "busy" ? "Rewriting" : by ? `Rewrite with ${by}` : "Connect your key"}
        </button>
        {asking.state === "busy" && (
          <button type="button" className="plate" onClick={stop}>
            Stop
          </button>
        )}
      </div>
      <p role="status" className="rewrite-status">
        {asking.state === "busy" && (asking.soFar ? `${whole(asking.soFar.length)} characters so far.` : "Reading your prompt.")}
        {asking.state === "failed" && `${asking.error.message} Your prompt has not changed.`}
      </p>
      {asking.state === "done" && <Result rewrite={asking.result} onTake={onTake} onClose={reset} />}
    </section>
  );
}

function Result({ rewrite, onTake, onClose }: { rewrite: Rewrite & { from: string }; onTake: (text: string) => void; onClose: () => void }) {
  const { from, prompt, changes, newNumbers, model } = rewrite;
  const pieces = useMemo(() => diffWords(from, prompt), [from, prompt]);
  const [before, after] = [useWeighing(from), useWeighing(prompt)];
  const tokens = (reading: typeof before, text: string) => (reading.text === text ? reading.weighing.count : roughWeight(text));
  const [old, fresh] = [tokens(before, from), tokens(after, prompt)];
  return (
    <div className="rewrite-result">
      <p className="rewrite-sum">
        {whole(old)} tokens before, {whole(fresh)} after{fresh > old ? ". Clearer can be longer." : "."}
      </p>
      <p className="diff">
        {pieces.map((piece, i) => (piece.state === "same" ? <span key={i}>{piece.text}</span> : piece.state === "added" ? <ins key={i}>{piece.text}</ins> : <del key={i}>{piece.text}</del>))}
      </p>
      {newNumbers.length > 0 && <p className="alert">Please check: {newNumbers.join(", ")} {newNumbers.length === 1 ? "was" : "were"} not in your prompt.</p>}
      <ul className="rewrite-why">
        {changes.map(({ what, why }) => (
          <li key={what}>
            <b>{what.replace(/[\s.:]+$/, "")}.</b> {why}
          </li>
        ))}
      </ul>
      <p className="soft">Written by {model}. Models make mistakes, so read it before you use it.</p>
      <div className="row">
        <button
          type="button"
          className="plate is-main"
          onClick={() => {
            onTake(prompt);
            onClose();
          }}
        >
          Take it
        </button>
        <Copy text={prompt}>Copy it</Copy>
        <Link href="/compare" className="plate" onClick={() => changeOrder({ second: prompt })}>
          Compare on two bowls
        </Link>
        <button type="button" className="plate" onClick={onClose}>
          Keep mine
        </button>
      </div>
    </div>
  );
}
