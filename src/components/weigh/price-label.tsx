"use client";

import { useMemo } from "react";
import { makers, type Model } from "@/data/models";
import { costOf, dayInWords, money, nextPrice, ratesFor, share, short, whole } from "@/lib/prices";
import { useMakerCount } from "@/lib/shop/use-maker-count";
import type { Weight } from "@/lib/shop/use-weight";
import { useToday } from "@/lib/shop/today";
import { howSure } from "@/lib/tokens/estimate";
import { useSettled } from "@/lib/use-settled";

interface Props {
  text: string;
  model: Model;
  weight: Weight;
  answer: number;
  times: number;
}

/** The label the till prints: weight, price and share of the window. It is printed again when the needle has settled. */
export function PriceLabel({ text, model, weight, answer, times }: Props) {
  const day = useToday();
  const { net, wrapping, total, isExact, isRough, countedBy, margin } = weight;
  const about = isExact ? "" : "about ";
  const now = useMemo(() => {
    const rates = ratesFor(model, day, total);
    const prompt = costOf(model, day, { input: total, output: 0 });
    const reply = total ? costOf(model, day, { input: total, output: answer }) - prompt : 0;
    const next = nextPrice(model, day);
    return {
      name: model.name,
      lines: [
        ["Your words", `${about}${whole(net)}`],
        ["Wrapping", wrapping === null ? "not published" : wrapping ? `about ${whole(wrapping)}` : "none"],
        ["One prompt", money(prompt)],
        [`One answer, ${whole(answer)} tokens`, money(reply)],
        ["Window used", `${share(total, model.window)} of ${short(model.window)}`],
      ],
      sum: money((prompt + reply) * times),
      times: times === 1 ? "for one prompt and its answer" : `for ${whole(times)} prompts and answers`,
      isLong: rates.isLong,
      isTooLong: total > (model.maxInput ?? model.window),
      next: next && `From ${dayInWords(next.from)}: $${next.input} per million tokens in, $${next.output} out.`,
    };
  }, [about, answer, day, model, net, times, total, wrapping]);
  const print = useSettled(now, 260);
  // It lives out here, because a new label starts from nothing and would drop a running request.
  const maker = useMakerCount(text, model);

  return (
    <div className="label" key={`${print.name}${print.sum}${print.lines.join()}`}>
      <h2>{print.name}</h2>
      <dl>
        {print.lines.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p className="label-sum">
        <b>{print.sum}</b> <span>{print.times}</span>
      </p>
      {print.isTooLong && <p className="label-loud">Too long for this model. It takes {whole(model.maxInput ?? model.window)} tokens at most.</p>}
      {print.isLong && !print.isTooLong && <p>The higher price for very long prompts counts here.</p>}
      {print.next && <p>{print.next}</p>}
      <p className="stamp" data-sure={isExact || undefined}>
        {isExact ? "Exact" : isRough ? "Rough guess" : "Estimate"}
      </p>
      <p>
        {countedBy
          ? `Counted by ${countedBy} for exactly this text, wrapping included.${model.maker === "anthropic" ? " Anthropic says that the bill can differ by a few tokens." : ""}`
          : isRough
            ? weight.reading.isBroken
              ? "The tokenizer did not load. Check your connection and change the text to try again."
              : "The tokenizer is on its way, about 1 MB, once. Then the number gets exact."
            : howSure(model, { tokens: net, isExact, margin })}
      </p>
      {!isExact && maker.by && text.trim() && (
        <button type="button" className="text-button" onClick={maker.count} disabled={maker.isBusy}>
          {maker.isBusy ? `Asking ${maker.by}` : maker.hasKey ? `Send the text to ${maker.by} for the exact count` : `Get the exact count with your ${maker.by} key`}
        </button>
      )}
      {maker.problem && <p role="alert">{maker.problem}</p>}
      <p>
        Costs are estimates before tax. Prices checked on {dayInWords(model.checked)} at{" "}
        <a href={model.source} target="_blank" rel="noreferrer">
          {model.seller ?? makers[model.maker]}
        </a>
        .
      </p>
    </div>
  );
}
