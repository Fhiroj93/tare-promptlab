"use client";

import { useState } from "react";
import { Tiles } from "@/components/tiles";
import { words } from "@/data/lesson";
import type { Packed } from "@/lib/tokens/at-build";
import { counter } from "@/lib/tokens/counter";
import { useWeighing } from "@/lib/tokens/use-weighing";

/** Any word, cut into large tiles with the numbers the model sees. */
export function TryWord({ weighed }: { weighed: Packed[] }) {
  const [known] = useState(() => counter.rememberAll(words, weighed));
  const [word, setWord] = useState<string>(words[0]);
  const typed = useWeighing(word, known[0]);
  const sample = words.findIndex((item) => item === word);
  const [weighing, text] = sample >= 0 ? [known[sample], word] : [typed.weighing, typed.text];
  return (
    <div className="try">
      <label htmlFor="try-word">Cut a word of your own</label>
      <input id="try-word" value={word} maxLength={60} onChange={(event) => setWord(event.target.value)} spellCheck={false} autoComplete="off" />
      <p className="try-tiles" aria-live="polite">
        <Tiles weighing={weighing} text={text} withIds />
        <span className="sr-only">{weighing.count} tokens</span>
      </p>
      <div className="words-row">
        {words.map((item) => (
          <button key={item} type="button" className="text-button" aria-pressed={item === word} onClick={() => setWord(item)}>
            {item}
          </button>
        ))}
      </div>
    </div>
  );
}
