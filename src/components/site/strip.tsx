"use client";

import Link from "next/link";
import { useRef, ViewTransition } from "react";
import { ModelPick } from "@/components/controls";
import { Scale } from "@/components/scale/scale";
import { costOf, money, share, whole } from "@/lib/prices";
import { changeOrder, locateWords, useOrder } from "@/lib/shop/order";
import { useToday } from "@/lib/shop/today";
import { useWeight } from "@/lib/shop/use-weight";

/** The counter follows the visitor through the shop: the same scale, smaller, with the prompt they work on. */
export function Strip() {
  const { text: own, shown, chosen, answer, times } = useOrder();
  const text = shown ?? own;
  const day = useToday();
  const air = useRef<HTMLCanvasElement>(null);
  const { net, total, isExact, reading } = useWeight(text, chosen);
  const cost = total ? costOf(chosen, day, { input: total, output: answer }) * times : 0;
  return (
    <aside className="strip" aria-label="The scale, with the price">
      <div className="strip-scale">
        <ViewTransition name="scale" share="carry" default="none">
          <Scale air={air} weighing={reading.weighing} text={reading.text} tokens={net} locate={locateWords} size="small" />
        </ViewTransition>
        <Link href="/" className="strip-link" aria-label="Back to the large scale" />
      </div>
      <canvas ref={air} className="air" aria-hidden="true" />
      <div className="strip-front">
        <p className="strip-weight">
          {!isExact && "about "}
          <b>{whole(net)}</b> {net === 1 ? "token" : "tokens"}
        </p>
        <p className="strip-price">
          <b>{money(cost)}</b> for {whole(times)} prompts and answers
        </p>
        <p className="strip-share">
          <b>{share(total, chosen.window)}</b> of the window
        </p>
        <ModelPick label="Price for" value={chosen.id} onChange={(model) => changeOrder({ model })} />
      </div>
    </aside>
  );
}
