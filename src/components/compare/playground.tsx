"use client";

import { useId, useMemo, useState } from "react";
import { Amount, Copy } from "@/components/controls";
import { useAiModels } from "@/lib/ai/session";
import type { AiConfig } from "@/lib/ai/types";
import { costOf, money, whole } from "@/lib/prices";
import { onOurList, seconds, type Run } from "@/lib/run/result";
import { fill, variablesOf } from "@/lib/run/variables";
import { openKeyDesk } from "@/lib/shop/key-desk";
import { shortName } from "@/lib/shop/names";
import { useToday } from "@/lib/shop/today";
import { useAsker, type Asking } from "@/lib/shop/use-asker";

/** Runs one prompt, or two side by side, with the visitor's own key. */
export function Playground({ texts }: { texts: readonly [string, string] }) {
  const id = useId();
  const [left, right] = [useAsker<Run>(), useAsker<Run>()];
  const { session } = left;
  const options = useAiModels();
  const [values, setValues] = useState<Record<string, string>>({});
  const [limit, setLimit] = useState(2000);
  /** Empty means: the model that was picked when the key was connected. */
  const [picked, setPicked] = useState<[string, string]>(["", ""]);
  const [isTwice, setTwice] = useState(false);
  const [first, second] = texts;
  const names = useMemo(() => variablesOf(first, second), [first, second]);
  const missing = names.filter((name) => !values[name]?.trim());
  const by = session ? shortName(session) : null;
  const isBusy = left.asking.state === "busy" || right.asking.state === "busy";
  // The second bowl can hold another prompt, or the same prompt can go to a second model.
  const other = second.trim() ? second : isTwice ? first : "";
  const hasTwo = Boolean(other);

  function start() {
    if (!session) return openKeyDesk();
    const send = (asker: typeof left, prompt: string, model: string) => {
      const config: AiConfig = { ...session, model: model.trim() || session.model };
      void asker.ask(async (active, handlers) => {
        const { run } = await import("@/lib/run/run");
        return run(active, fill(prompt, values), limit, handlers);
      }, config);
    };
    send(left, first, picked[0]);
    if (hasTwo) send(right, other, picked[1]);
    else right.reset();
  }

  return (
    <section className="run" id="run" aria-labelledby="run-title">
      <div className="run-head">
        <h2 id="run-title">Run it</h2>
        <p>{by ? `The prompt goes to ${by} when you press the button, straight from this browser.` : "See the answer, the time, the tokens and the cost. For this you need your own key. It goes straight from this browser to the provider."}</p>
      </div>
      {names.length > 0 && (
        <div className="run-values">
          <h3>Fill in the places</h3>
          {names.map((name, i) => (
            <div key={name} className="field">
              <label htmlFor={`${id}-${i}`}>{name}</label>
              <textarea id={`${id}-${i}`} rows={values[name]?.includes("\n") || (values[name]?.length ?? 0) > 60 ? 4 : 1} value={values[name] ?? ""} onChange={(event) => setValues((all) => ({ ...all, [name]: event.target.value }))} />
            </div>
          ))}
        </div>
      )}
      <div className="run-set">
        {session && (
          <>
            {[0, 1].slice(0, hasTwo ? 2 : 1).map((side) => (
              <div key={side} className="field">
                <label htmlFor={`${id}-model-${side}`}>{hasTwo ? (side ? "Model on the right" : "Model on the left") : "Model"}</label>
                <input
                  id={`${id}-model-${side}`}
                  list={`${id}-models`}
                  value={picked[side]}
                  placeholder={session.model}
                  onChange={(event) => setPicked((now) => (side ? [now[0], event.target.value] : [event.target.value, now[1]]))}
                  spellCheck={false}
                  autoComplete="off"
                />
              </div>
            ))}
            <datalist id={`${id}-models`}>
              {options.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </datalist>
          </>
        )}
        <Amount label="Stop an answer after, tokens" value={limit} max={64_000} onChange={setLimit} />
        {!second.trim() && (
          <label className="tick">
            <input type="checkbox" checked={isTwice} onChange={(event) => setTwice(event.target.checked)} />
            Same prompt on two models
          </label>
        )}
      </div>
      <div className="row">
        <button type="button" className="plate is-main" onClick={start} disabled={!first.trim() || isBusy || (Boolean(session) && limit < 1)}>
          {!by ? "Connect your key" : isBusy ? "Running" : hasTwo ? `Run both with ${by}` : `Run with ${by}`}
        </button>
        {isBusy && (
          <button
            type="button"
            className="plate"
            onClick={() => {
              left.stop();
              right.stop();
            }}
          >
            Stop
          </button>
        )}
        {by && missing.length > 0 && <p>Still empty: {missing.join(", ")}. The model will see the braces.</p>}
      </div>
      <div className="answers">
        <Answer asking={left.asking} name={hasTwo ? "Left" : "Answer"} limit={limit} />
        {hasTwo && <Answer asking={right.asking} name="Right" limit={limit} />}
      </div>
    </section>
  );
}

function Answer({ asking, name, limit }: { asking: Asking<Run>; name: string; limit: number }) {
  const day = useToday();
  if (asking.state === "idle") return null;
  if (asking.state !== "done") {
    const isCut = asking.state === "failed" && asking.error.kind === "too-long" && Boolean(asking.soFar);
    return (
      <article className="answer">
        <h3>{name}</h3>
        <p role="status">
          {asking.state === "busy" ? (asking.soFar ? "Writing." : "Waiting for the first words.") : isCut ? `Stopped at your limit of ${whole(limit)} tokens. Raise it to see the rest.` : asking.error.message}
        </p>
        <p className="answer-text">{asking.soFar}</p>
      </article>
    );
  }
  const { text, model, time, first, input, output } = asking.result;
  const known = onOurList(model);
  const cost = known && input !== undefined && output !== undefined ? costOf(known, day, { input, output }) : null;
  const facts: [string, string][] = [
    ["Time", `${seconds(time)}${first === null ? "" : `, first words after ${seconds(first)}`}`],
    ["Tokens in", input === undefined ? "not reported" : whole(input)],
    ["Tokens out", output === undefined ? "not reported" : whole(output)],
    ["Cost", cost === null ? "price not on our list" : `${money(cost)}, before tax`],
  ];
  return (
    <article className="answer">
      <h3>
        {name} <small>{model}</small>
      </h3>
      <dl>
        {facts.map(([what, value]) => (
          <div key={what}>
            <dt>{what}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p className="answer-text">{text}</p>
      <Copy text={text}>Copy the answer</Copy>
    </article>
  );
}
