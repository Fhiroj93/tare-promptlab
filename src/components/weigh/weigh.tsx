"use client";

import { useRef, useState, ViewTransition } from "react";
import { Amount, ModelPick } from "@/components/controls";
import { Paper } from "@/components/paper/paper";
import { Scale } from "@/components/scale/scale";
import { samples } from "@/data/samples";
import { share, whole } from "@/lib/prices";
import { changeOrder, locateWords, useOrder } from "@/lib/shop/order";
import { useWeight } from "@/lib/shop/use-weight";
import type { Packed } from "@/lib/tokens/at-build";
import { counter } from "@/lib/tokens/counter";
import { useSettled } from "@/lib/use-settled";
import { PriceLabel } from "./price-label";

/** The wall of the shop: words on the left, the scale in the middle, the till with its label on the right. */
export function Weigh({ weighed }: { weighed: Packed[] }) {
  const { text, chosen, answer, times } = useOrder();
  const air = useRef<HTMLCanvasElement>(null);
  // The samples were weighed when the site was built, so the tokenizer is only loaded for a text of your own.
  const [known] = useState(() => counter.rememberAll(samples.map((item) => item.text), weighed));
  const sample = samples.findIndex((item) => item.text === text);
  const weight = useWeight(text, chosen, known[sample]);
  const { net, isExact, reading } = weight;
  const spoken = useSettled(`The scale says ${isExact ? "" : "about "}${whole(net)} tokens, ${share(weight.total, chosen.window)} of the context window of ${chosen.name}.`, 900);

  return (
    <div className="wall">
      <div className="words">
        <Paper label="Your prompt" value={text} onChange={(next) => changeOrder({ text: next })} reading={reading} placeholder="Write or paste your prompt here" isLarge>
          <div className="words-row">
            {samples.map(({ name, text: next }, i) => (
              <button key={name} type="button" className="text-button" aria-pressed={i === sample} onClick={() => changeOrder({ text: next })}>
                {name}
              </button>
            ))}
            <button type="button" className="text-button" onClick={() => changeOrder({ text: "" })} disabled={!text}>
              Empty the scale
            </button>
          </div>
        </Paper>
      </div>
      <div className="stand">
        <ViewTransition name="scale" share="carry" default="none">
          <Scale air={air} weighing={reading.weighing} text={reading.text} tokens={net} isAbout={!isExact} locate={locateWords} spoken={spoken} />
        </ViewTransition>
      </div>
      <div className="till">
        <div className="till-paper">
          <PriceLabel text={text} model={chosen} weight={weight} answer={answer} times={times} />
        </div>
        <div className="till-keys">
          <ModelPick label="Price for" value={chosen.id} onChange={(model) => changeOrder({ model })} />
          <Amount label="Answer, tokens" value={answer} max={chosen.maxOutput ?? 100_000} onChange={(next) => changeOrder({ answer: next })} />
          <Amount label="Times sent" value={times} max={100_000_000} onChange={(next) => changeOrder({ times: next })} />
        </div>
      </div>
      <canvas ref={air} className="air" aria-hidden="true" />
    </div>
  );
}
