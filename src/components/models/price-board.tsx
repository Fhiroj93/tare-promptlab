"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { Amount } from "@/components/controls";
import { makers, models } from "@/data/models";
import { billsFor } from "@/lib/bill";
import { dayInWords, money, nextPrice, priceOn, rate, short, whole } from "@/lib/prices";
import { changeOrder, useOrder } from "@/lib/shop/order";
import { useToday } from "@/lib/shop/today";
import { weightOn } from "@/lib/tokens/estimate";
import { useWeighing } from "@/lib/tokens/use-weighing";

/** Every model with its price, sorted by what the visitor's own use would cost. */
export function PriceBoard() {
  const { text, answer, times, model: chosen } = useOrder();
  const day = useToday();
  const { weighing } = useWeighing(text);
  /** Null: the prompt on the scale counts, with its own weight on every model. */
  const [typed, setTyped] = useState<number | null>(null);
  const [cached, setCached] = useState(0);
  const bills = useMemo(
    () => billsFor(models, day, { promptOn: (model) => typed ?? weightOn(model.cutter, weighing).tokens, answer, times, cachedShare: cached / 100 }),
    [day, typed, weighing, answer, times, cached],
  );
  const most = Math.max(...bills.filter((bill) => !bill.isTooLong).map((bill) => bill.sum), Number.MIN_VALUE);

  return (
    <>
      <form className="use" onSubmit={(event) => event.preventDefault()} aria-label="Your use">
        <Amount label="Prompt, tokens" value={typed ?? weighing.count} max={10_000_000} onChange={setTyped} />
        <Amount label="Answer, tokens" value={answer} max={1_000_000} onChange={(next) => changeOrder({ answer: next })} />
        <Amount label="Requests" value={times} max={1_000_000_000} onChange={(next) => changeOrder({ times: next })} />
        <Amount label="Read from cache, %" value={cached} max={100} onChange={setCached} />
        <p>
          {typed === null ? (
            "The prompt on the scale counts. Its weight differs a little from maker to maker, and that is in the bill."
          ) : (
            <button type="button" className="text-button" onClick={() => setTyped(null)}>
              Use the prompt on the scale again
            </button>
          )}
        </p>
      </form>
      <div className="prices">
        <table>
          <caption className="sr-only">Prices in US dollars per million tokens, and the bill for your use, cheapest first</caption>
          <thead>
            <tr>
              <th scope="col">Model</th>
              <th scope="col">In</th>
              <th scope="col">From cache</th>
              <th scope="col">Out</th>
              <th scope="col">Window</th>
              <th scope="col">Longest answer</th>
              <th scope="col">Your bill</th>
            </tr>
          </thead>
          <tbody>
            {bills.map(({ model, sum, isTooLong }) => {
              const now = priceOn(model, day);
              const next = nextPrice(model, day);
              return (
                <tr key={model.id} data-chosen={model.id === chosen || undefined}>
                  <th scope="row">
                    <button type="button" onClick={() => changeOrder({ model: model.id })} aria-pressed={model.id === chosen}>
                      {model.name}
                    </button>
                    <small>
                      {model.maker === "open" ? `Open model, price at ${model.seller ?? "DeepSeek"}` : makers[model.maker]}. Tokens are {model.cutter === "o200k" ? "counted exactly." : "estimated."}
                      {model.free && ` ${model.free}.`}
                    </small>
                    {next && (
                      <small>
                        From {dayInWords(next.from)}: {rate(next.input)} in, {rate(next.output)} out.
                      </small>
                    )}
                    {now.long && (
                      <small>
                        Over {short(now.long.over)} tokens: {rate(now.long.input)} in, {rate(now.long.output)} out.
                      </small>
                    )}
                    {model.note && <small>{model.note}</small>}
                  </th>
                  <td data-label="In">{rate(now.input)}</td>
                  <td data-label="From cache">{rate(now.cached)}</td>
                  <td data-label="Out">{rate(now.output)}</td>
                  <td data-label="Window">{short(model.window)}</td>
                  <td data-label="Longest answer">{model.maxOutput === null ? "not published" : short(model.maxOutput)}</td>
                  <td data-label="Your bill" className="bill">
                    <b>{isTooLong ? "too long" : money(sum)}</b>
                    <i style={{ "--part": isTooLong ? 0 : sum / most } as CSSProperties} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="soft">
          US dollars per million tokens, before tax. The bill is an estimate for {whole(times)} requests. Free tiers, batch prices and the fee for writing to a cache are not in it. Every price was checked on {dayInWords(models[0].checked)}.
        </p>
        <ul className="sources">
          {[...new Map(models.map((model) => [model.source, model])).values()].map((model) => (
            <li key={model.source}>
              <a href={model.source} target="_blank" rel="noreferrer">
                {model.seller ?? (model.maker === "open" ? "DeepSeek" : makers[model.maker])} price page
              </a>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
