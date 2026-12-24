"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { kinds, shelf, type ShelfPrompt } from "@/data/shelf";
import { download } from "@/lib/browser";
import { addPrompts, asJson, asMarkdown, readPrompts, savePrompt, useSaved } from "@/lib/shelf/saved";
import { useOrder } from "@/lib/shop/order";
import { roughWeight } from "@/lib/tokens/estimate";
import { Jar } from "./jar";
import { OpenJar, type Opened } from "./open-jar";

/** `weights` are the exact token counts of the shop's own prompts, taken when the site was built. */
export function Shelf({ weights }: { weights: Record<string, number> }) {
  const { text } = useOrder();
  const saved = useSaved();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<Opened | null>(null);
  const [says, setSays] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const id = useId();
  const most = Math.max(...Object.values(weights));
  const wanted = search.trim().toLowerCase();
  const isWanted = ({ name, text: words }: Pick<ShelfPrompt, "name" | "text">) => !wanted || `${name} ${words}`.toLowerCase().includes(wanted);
  const found = shelf.filter(isWanted);
  const own = saved.filter(isWanted);

  function keep(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const name = new FormData(form).get("name");
    if (!savePrompt(typeof name === "string" ? name : "", text)) return setSays("Your browser has no room or blocks storage. Copy the prompt or save it as a file.");
    form.reset();
    setSays("It is on your shelf.");
  }

  async function bring(files: FileList | null) {
    const picked = files?.[0];
    if (!picked) return;
    try {
      const prompts = readPrompts(await picked.text());
      if (!prompts.length) return setSays("There are no prompts from Tare in this file.");
      const added = addPrompts(prompts);
      setSays(added === null ? "Your browser has no room for these prompts." : added ? `${added} added.` : "They are all on your shelf already.");
    } catch {
      setSays("This file cannot be read. Pick a JSON file that Tare has saved.");
    }
  }

  const date = () => new Date().toISOString().slice(0, 10);

  return (
    <main className="shelf">
      <div className="page-head">
        <h1>Take one off the shelf.</h1>
        <p>{shelf.length} prompts that say what they want, for whom and in which form. The fuller the jar, the heavier the prompt.</p>
        <div className="shelf-find">
          <div className="field">
            <label htmlFor={`${id}-search`}>Find a prompt</label>
            <input id={`${id}-search`} type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
          </div>
          <a href="#own" className="plate">
            {saved.length ? `Your own prompts, ${saved.length}` : "Keep your own prompts"}
          </a>
        </div>
        <p role="status" className="sr-only">
          {wanted ? `${found.length + own.length} found` : ""}
        </p>
      </div>
      {kinds.map((kind) => {
        const row = found.filter((prompt) => prompt.kind === kind);
        return (
          row.length > 0 && (
            <section key={kind} className="shelf-row" aria-labelledby={`${id}-${kind}`}>
              <h2 id={`${id}-${kind}`}>{kind}</h2>
              <ul className="jars">
                {row.map((prompt) => (
                  <li key={prompt.id}>
                    <Jar name={prompt.name} tokens={weights[prompt.id]} most={most} onOpen={() => setOpen({ name: prompt.name, text: prompt.text })} />
                  </li>
                ))}
              </ul>
            </section>
          )
        );
      })}
      {!found.length && <p className="shelf-none">Nothing on the shelf has “{search.trim()}” in it. Try a shorter word.</p>}
      <section id="own" className="board-own" aria-labelledby={`${id}-own`}>
        <h2 id={`${id}-own`}>Your shelf</h2>
        <form onSubmit={keep} className="keep">
          <div className="field">
            <label htmlFor={`${id}-name`}>Keep the prompt on the scale as</label>
            <input id={`${id}-name`} name="name" maxLength={200} placeholder="A name for it" autoComplete="off" />
          </div>
          <button type="submit" className="plate is-main" disabled={!text.trim()}>
            Keep it
          </button>
        </form>
        {own.length > 0 && (
          <ul className="jars">
            {own.map((prompt) => (
              <li key={prompt.id}>
                <Jar name={prompt.name} tokens={roughWeight(prompt.text)} most={most} onOpen={() => setOpen(prompt)} />
              </li>
            ))}
          </ul>
        )}
        <div className="row">
          <button type="button" className="plate" disabled={!saved.length} onClick={() => download(`tare-prompts-${date()}.json`, asJson(saved), "application/json")}>
            Save all as JSON
          </button>
          <button type="button" className="plate" disabled={!saved.length} onClick={() => download(`tare-prompts-${date()}.md`, asMarkdown(saved), "text/markdown")}>
            Save all as Markdown
          </button>
          <button type="button" className="plate" onClick={() => file.current?.click()}>
            Bring back a JSON file
          </button>
          <input
            ref={file}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(event) => {
              void bring(event.target.files);
              event.target.value = "";
            }}
          />
        </div>
        <p role="status">{says}</p>
        <p className="soft">Your prompts are stored in this browser only. They are gone when you clear its data, so save a file of the ones you need.</p>
      </section>
      {open && <OpenJar key={open.name} prompt={open} onClose={() => setOpen(null)} />}
    </main>
  );
}
