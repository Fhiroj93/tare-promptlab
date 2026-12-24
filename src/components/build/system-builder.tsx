"use client";

import { useId, useState } from "react";
import { blocks, starters, type Block } from "@/data/blocks";
import { composePrompt, withLine } from "@/lib/build/system-prompt";
import { useOnScale } from "@/lib/shop/order";
import { useWeighing } from "@/lib/tokens/use-weighing";
import { BuildTabs } from "./build-tabs";
import { Finished } from "./finished";

function BlockCard({ block, value, onChange }: { block: Block; value: string; onChange: (text: string) => void }) {
  const id = useId();
  const { count } = useWeighing(value).weighing;
  // Zero means that the tokenizer is still on its way.
  const weight = count ? `${count} ${count === 1 ? "token" : "tokens"}` : "weighing";
  return (
    <li className="block" data-filled={value.trim() ? true : undefined}>
      <label htmlFor={id}>
        {block.question} <span>{value.trim() ? weight : "not used"}</span>
      </label>
      <textarea id={id} value={value} rows={Math.min(8, Math.max(1, value.split("\n").length + Math.floor(value.length / 90)))} onChange={(event) => onChange(event.target.value)} spellCheck={false} />
      <p className="block-more">
        {block.suggestions
          .filter(({ text }) => !value.includes(text))
          .map(({ label, text }) => (
            <button key={label} type="button" className="text-button" onClick={() => onChange(withLine(value, text))}>
              {label}
            </button>
          ))}
      </p>
    </li>
  );
}

/** Stacks blocks into a system prompt. The strip at the bottom weighs the result while it grows. */
export function SystemBuilder() {
  const [parts, setParts] = useState<Record<string, string>>(starters[0].text);
  const text = composePrompt(parts);
  useOnScale(text);
  return (
    <main className="build">
      <div className="page-head">
        <h1>Build a system prompt.</h1>
        <p>A system prompt tells a model who it is and how to work, before anyone asks a question. Fill in the blocks you need and leave the rest empty.</p>
        <BuildTabs open="system" />
      </div>
      <div className="build-blocks">
        <p className="words-row">
          Start with an example:
          {starters.map((starter) => (
            <button key={starter.name} type="button" className="text-button" aria-pressed={parts === starter.text} onClick={() => setParts(starter.text)}>
              {starter.name}
            </button>
          ))}
          <button type="button" className="text-button" onClick={() => setParts({})}>
            Empty all blocks
          </button>
        </p>
        <ol>
          {blocks.map((block) => (
            <BlockCard key={block.id} block={block} value={parts[block.id] ?? ""} onChange={(next) => setParts((all) => ({ ...all, [block.id]: next }))} />
          ))}
        </ol>
      </div>
      <Finished title="Your system prompt" text={text} name="System prompt" />
    </main>
  );
}
