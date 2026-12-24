"use client";

import { useMemo } from "react";
import type { Model } from "@/data/models";
import { costOf, money, share, whole } from "@/lib/prices";
import { review } from "@/lib/review/review";
import { useToday } from "@/lib/shop/today";
import type { Weight } from "@/lib/shop/use-weight";
import { diffWords } from "@/lib/text/word-diff";
import { useCalmText } from "@/lib/use-settled";

interface Props {
  texts: readonly [string, string];
  weights: readonly [Weight, Weight];
  model: Model;
  answer: number;
  times: number;
}

/** Characters in both texts. Nobody reads a longer list of changes, and it would slow the page down. */
const MOST = 40_000;

/** Both prompts in numbers, and what changed word by word. */
export function Differences({ texts, weights, model, answer, times }: Props) {
  const day = useToday();
  const [first, second] = [useCalmText(texts[0]), useCalmText(texts[1])];
  const scores = useMemo(() => [review(first).score, review(second).score], [first, second]);
  const isLong = first.length + second.length > MOST;
  const pieces = useMemo(() => (isLong ? [] : diffWords(first, second)), [isLong, first, second]);
  const same = pieces.reduce((sum, piece) => sum + (piece.state === "same" ? piece.text.length : 0), 0);
  const isAlike = same / Math.max(first.length, second.length, 1) > 0.3;
  const all = (weight: Weight) => costOf(model, day, { input: weight.total, output: answer }) * times;
  const [low, high] = [Math.min(all(weights[0]), all(weights[1])), Math.max(all(weights[0]), all(weights[1]))];
  const rows: [string, string, string][] = [
    ["Tokens", ...pair(weights.map((weight) => `${weight.isExact ? "" : "about "}${whole(weight.net)}`))],
    ["Words", ...pair(weights.map((weight) => whole(weight.reading.weighing.words)))],
    [`${whole(times)} prompts and answers`, ...pair(weights.map((weight) => money(all(weight))))],
    ["Share of the window", ...pair(weights.map((weight) => share(weight.total, model.window)))],
    ["Score of the review", ...pair(scores.map((score) => (score === null ? "no score" : `${score} of 100`)))],
  ];
  return (
    <section className="differences" aria-labelledby="differences">
      <h2 id="differences">What is the difference?</h2>
      <table>
        <thead>
          <tr>
            <td />
            <th scope="col">First</th>
            <th scope="col">Second</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, a, b]) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td>{a}</td>
              <td>{b}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        {high === low ? "Both cost the same" : `Over ${whole(times)} runs the lighter one saves ${money(high - low)}`} on {model.name}, if both answers have {whole(answer)} tokens.
      </p>
      {isAlike ? (
        <div>
          <h3>Word by word</h3>
          <p className="diff">
            {pieces.map((piece, i) => (piece.state === "same" ? <span key={i}>{piece.text}</span> : piece.state === "added" ? <ins key={i}>{piece.text}</ins> : <del key={i}>{piece.text}</del>))}
          </p>
          <p className="soft">Struck out: only in the first prompt. Boxed: only in the second.</p>
        </div>
      ) : (
        <p className="soft">{isLong ? "These texts are too long to list every changed word." : "These two have hardly a sentence in common, so there is no word by word list."}</p>
      )}
    </section>
  );
}

const pair = (list: string[]) => [list[0], list[1]] as [string, string];
