"use client";

import { useId, useState, type CSSProperties } from "react";
import { ModelPick } from "@/components/controls";
import { models, type Cutter } from "@/data/models";
import { share, short, whole } from "@/lib/prices";
import { fillBox, PLACES } from "@/lib/scale/box-of-chocolates";
import { changeOrder, useOrder } from "@/lib/shop/order";
import { useWeight } from "@/lib/shop/use-weight";
import { weightOn } from "@/lib/tokens/estimate";
import type { Weighing } from "@/lib/tokens/types";

const PAGE_WORDS = 500;
const MESSAGE_WORDS = 150;

/** How many tokens a number of plain English words has, taken from a real text and each maker's way to cut. */
function tokensFor(words: number, cutter: Cutter, page: Pick<Weighing, "count" | "mix" | "words">) {
  return Math.round((weightOn(cutter, page).tokens / page.words) * words);
}

interface SliderProps {
  label: string;
  value: number;
  max: number;
  step: number;
  says: string;
  onChange: (value: number) => void;
}

function Slider({ label, value, max, step, says, onChange }: SliderProps) {
  const id = useId();
  return (
    <div className="slider">
      <label htmlFor={id}>{label}</label>
      <output htmlFor={id}>{says}</output>
      <input id={id} type="range" min={0} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} aria-valuetext={says} />
    </div>
  );
}

/** The context window as a box of chocolates with a hundred places. */
export function Fit({ page }: { page: Pick<Weighing, "count" | "mix" | "words"> }) {
  const { text, chosen, answer } = useOrder();
  const { total: prompt } = useWeight(text, chosen);
  const [pages, setPages] = useState(120);
  const [messages, setMessages] = useState(40);
  const { window, cutter, name } = chosen;
  const documents = tokensFor(pages * PAGE_WORDS, cutter, page);
  const chat = tokensFor(messages * MESSAGE_WORDS, cutter, page);
  const room = Math.min(answer, chosen.maxOutput ?? answer);
  const used = prompt + documents + chat + room;
  const left = window - used;
  const places = fillBox([prompt, documents, chat, room], window);
  const fitting = models.filter((model) => prompt + tokensFor(pages * PAGE_WORDS + messages * MESSAGE_WORDS, model.cutter, page) + Math.min(answer, model.maxOutput ?? answer) <= model.window);
  const spare = Math.max(0, Math.ceil(-left / (window / PLACES)));

  return (
    <section id="fit" className="fit" aria-labelledby="fit-title">
      <div className="fit-words">
        <h2 id="fit-title">Will it all fit?</h2>
        <p>
          A model reads your prompt, your files and the whole chat at once, and its answer needs room too. All of it has to fit in the context window. Here the window of {name} is a box with a hundred places. One place holds {short(window / PLACES)} tokens.
        </p>
        <Slider label="Pages of documents" value={pages} max={2000} step={10} says={`${whole(pages)} pages, ${short(documents)} tokens`} onChange={setPages} />
        <Slider label="Messages in the chat so far" value={messages} max={1000} step={10} says={`${whole(messages)} messages, ${short(chat)} tokens`} onChange={setMessages} />
        <Slider label="Room for the answer" value={answer} max={chosen.maxOutput ?? 128_000} step={100} says={`${short(room)} tokens`} onChange={(next) => changeOrder({ answer: next })} />
        <ModelPick label="Model" value={chosen.id} onChange={(model) => changeOrder({ model })} />
      </div>
      <div className="fit-box">
        <ol className="tray" aria-hidden="true" data-full={left < 0 || undefined}>
          {places.map(({ kind, size }, i) => (
            <li key={i} data-kind={kind ?? undefined} style={{ "--size": size } as CSSProperties} />
          ))}
        </ol>
        {spare > 0 && (
          <div className="spare" aria-hidden="true">
            {Array.from({ length: Math.min(spare, 12) }, (_, i) => (
              <i key={i} />
            ))}
          </div>
        )}
        <p className="fit-says" role="status">
          {left >= 0 ? `It fits. ${short(left)} tokens stay free, that is ${share(left, window)} of the box.` : `Too much by ${short(-left)} tokens. Leave something out, or take a model with a larger window.`}
        </p>
        <ul className="fit-legend">
          <li data-kind="0">Your prompt, {short(prompt)}</li>
          <li data-kind="1">Documents, {short(documents)}</li>
          <li data-kind="2">Chat, {short(chat)}</li>
          <li data-kind="3">Room for the answer, {short(room)}</li>
        </ul>
        <p>
          This fits in {fitting.length} of the {models.length} models on our list{fitting.length > 0 && fitting.length < 8 && `: ${fitting.map((model) => model.name).join(", ")}`}. We count {PAGE_WORDS} English words for a page and {MESSAGE_WORDS} for a chat message.
        </p>
      </div>
    </section>
  );
}
