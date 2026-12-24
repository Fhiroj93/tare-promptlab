"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Copy } from "@/components/controls";
import { download } from "@/lib/browser";
import { removePrompt, savePrompt } from "@/lib/shelf/saved";
import { changeOrder } from "@/lib/shop/order";

export interface Opened {
  /** Set for prompts of the visitor. */
  id?: string;
  name: string;
  text: string;
}

/** One prompt, taken off the shelf. */
export function OpenJar({ prompt: { id, name, text }, onClose }: { prompt: Opened; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [isSaved, setSaved] = useState(false);
  const [isSure, setSure] = useState(false);
  useEffect(() => dialog.current?.showModal(), []);
  return (
    <dialog
      ref={dialog}
      className="desk open-jar"
      onClose={onClose}
      aria-labelledby="open-jar"
      // A click next to the panel closes it.
      onClick={(event) => event.target === event.currentTarget && dialog.current?.close()}
    >
      <h2 id="open-jar">{name}</h2>
      <pre tabIndex={0}>{text}</pre>
      {/\{\{.+?\}\}/.test(text) && <p>Words in {"{{double braces}}"} are places to fill in. On the Compare tab you get a field for each.</p>}
      <div className="desk-buttons">
        <Copy text={text} isMain />
        <Link href="/" className="plate" onClick={() => changeOrder({ text })}>
          Put on the scale
        </Link>
        <Link href="/compare#run" className="plate" onClick={() => changeOrder({ text })}>
          Fill in and run
        </Link>
        {id ? (
          <>
            <button type="button" className="plate" onClick={() => download(`${name.replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 60) || "prompt"}.txt`, text)}>
              Save as file
            </button>
            <button
              type="button"
              className="plate"
              onClick={() => {
                if (!isSure) return setSure(true);
                removePrompt(id);
                dialog.current?.close();
              }}
            >
              {isSure ? "Yes, throw it away" : "Throw away"}
            </button>
          </>
        ) : (
          <button type="button" className="plate" disabled={isSaved} onClick={() => setSaved(savePrompt(name, text))}>
            {isSaved ? "On your shelf" : "Keep a copy"}
          </button>
        )}
        <button type="button" className="plate" onClick={() => dialog.current?.close()}>
          Close
        </button>
      </div>
    </dialog>
  );
}
