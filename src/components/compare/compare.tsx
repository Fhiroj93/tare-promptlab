"use client";

import { useMemo } from "react";
import { ModelPick } from "@/components/controls";
import { Paper } from "@/components/paper/paper";
import { samples, secondSample } from "@/data/samples";
import { whole } from "@/lib/prices";
import { changeOrder, useOrder } from "@/lib/shop/order";
import { useWeight, type Weight } from "@/lib/shop/use-weight";
import { useSettled } from "@/lib/use-settled";
import { Balance } from "./balance";
import { Differences } from "./differences";
import { Playground } from "./playground";

function inWords(left: number, right: number): string {
  if (!left && !right) return "Both bowls are empty";
  if (left === right) return "Exactly the same weight";
  const [light, heavy] = [Math.min(left, right), Math.max(left, right)];
  return `${left > right ? "Left" : "Right"} is ${whole(heavy - light)} heavier${light ? `, ${Math.round((heavy / light - 1) * 100)}% more` : ""}`;
}

/** Keeps the same object while nothing changes, so that the balance is not woken up for nothing. */
const useLoad = ({ reading: { weighing, text }, net }: Weight) => useMemo(() => ({ weighing, text, tokens: net }), [weighing, text, net]);

export function Compare() {
  const { text, second, chosen, answer, times } = useOrder();
  const [first, other] = [useWeight(text, chosen), useWeight(second, chosen)];
  const says = inWords(first.net, other.net);
  const spoken = useSettled(`Left ${whole(first.net)} tokens, right ${whole(other.net)} tokens. ${says}.`, 900);
  return (
    <main className="compare">
      <div className="page-head">
        <h1>Which one is worth its weight?</h1>
        <p>Put a prompt into each bowl. See which is heavier, what changed and what it costs. Then run both and read the answers side by side.</p>
      </div>
      <section className="pans" aria-label="Two prompts on the balance">
        <Paper label="First prompt" value={text} onChange={(next) => changeOrder({ text: next })} reading={first.reading} placeholder="Write or paste a prompt here" />
        <Balance left={useLoad(first)} right={useLoad(other)} says={says} />
        <Paper label="Second prompt" value={second} onChange={(next) => changeOrder({ second: next })} reading={other.reading} placeholder="The other bowl is empty. Write or paste a second prompt here">
          <div className="words-row">
            <button type="button" className="text-button" onClick={() => changeOrder({ second: text })} disabled={!text || second === text}>
              Copy the first one
            </button>
            <button type="button" className="text-button" onClick={() => changeOrder({ text: samples[0].text, second: secondSample })} disabled={second === secondSample}>
              Show a sample
            </button>
            <button type="button" className="text-button" onClick={() => changeOrder({ text: second, second: text })} disabled={!second}>
              Swap
            </button>
          </div>
        </Paper>
        <ModelPick label="Weigh and price for" value={chosen.id} onChange={(model) => changeOrder({ model })} />
        <p className="sr-only" role="status">
          {spoken}
        </p>
      </section>
      {second.trim() && text.trim() && <Differences texts={[text, second]} weights={[first, other]} model={chosen} answer={answer} times={times} />}
      <Playground texts={[text, second]} />
    </main>
  );
}
