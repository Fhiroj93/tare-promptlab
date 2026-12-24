"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { PaperView, TILED_LENGTH, type Mark } from "@/lib/paper/paper-view";
import { isSample, wordsAreAt } from "@/lib/shop/order";
import type { Reading } from "@/lib/tokens/use-weighing";

interface Props {
  label: string;
  value: string;
  onChange: (text: string) => void;
  reading: Reading;
  marks?: readonly Mark[];
  /** Called with the place in the text that was clicked or reached with the arrow keys. */
  onPlace?: (at: number) => void;
  /** Puts the cursor on a part of the text, for example a blank to fill in. A new object does it again. */
  select?: { start: number; end: number } | null;
  placeholder: string;
  /** Short texts are set as large as a headline. */
  isLarge?: boolean;
  children?: ReactNode;
}

const NO_MARKS: readonly Mark[] = [];

const RIGHT_TO_LEFT = /^\P{L}*[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Adlam}]/u;

/**
 * With dir="auto" the browser searches the rest of the paragraph again for every line. That is nice for short texts,
 * but a megabyte then takes half a minute. For long texts the first letter decides, once.
 */
const directionOf = (text: string) => (text.length <= TILED_LENGTH ? "auto" : RIGHT_TO_LEFT.test(text.slice(0, 1000)) ? "rtl" : "ltr");

/** Short texts are written large on the wall. The longer the text, the smaller the type. */
function typeSize(length: number, isLarge: boolean): string {
  if (!isLarge) return length > 1200 ? "xs" : "s";
  return length <= 150 ? "xl" : length <= 320 ? "l" : length <= 900 ? "s" : "xs";
}

/** A text field whose words lie on tiles, cut the way the model cuts them. */
export function Paper({ label, value, onChange, reading, marks = NO_MARKS, onPlace, select = null, placeholder, isLarge = false, children }: Props) {
  const id = useId();
  const field = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const mirror = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const [view, setView] = useState<PaperView | null>(null);
  const isTiled = value.length <= TILED_LENGTH;
  const isFresh = reading.text === value && !reading.isBroken;

  useEffect(() => {
    if (!field.current || !canvas.current || !mirror.current) return;
    const next = new PaperView({ field: field.current, canvas: canvas.current, mirror: mirror.current });
    setView(next);
    return () => next.destroy();
  }, []);

  useEffect(() => {
    view?.show({ weighing: reading.weighing, isFresh: isFresh && isTiled, marks });
  }, [view, reading.weighing, isFresh, isTiled, marks]);

  // Someone may have typed before the page was ready to listen.
  useEffect(() => {
    const early = area.current?.value;
    if (early !== undefined && early !== value) onChange(early);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only once, when the page wakes up
  }, []);

  // The browser lays out a pasted text before React hears of it, so for a long one the direction has to be set before.
  useEffect(() => {
    const field = area.current;
    if (!field) return;
    const prepare = ({ data, dataTransfer }: InputEvent) => {
      const fresh = data ?? dataTransfer?.getData("text/plain") ?? "";
      if (fresh.length > TILED_LENGTH) field.dir = directionOf(fresh);
    };
    field.addEventListener("beforeinput", prepare);
    return () => field.removeEventListener("beforeinput", prepare);
  }, []);

  useEffect(() => {
    if (!select) return;
    area.current?.focus();
    area.current?.setSelectionRange(select.start, select.end);
  }, [select]);

  useEffect(() => (view ? wordsAreAt(view.locate) : undefined), [view]);

  return (
    <div className="paper">
      <label htmlFor={id}>{label}</label>
      <div className="paper-frame" data-type={typeSize(value.length, isLarge)} data-long={!isTiled || undefined}>
        <canvas ref={canvas} aria-hidden="true" />
        <div ref={field} className="paper-field">
          <div className="paper-sheet">
            <div ref={mirror} className="paper-mirror" dir="auto" aria-hidden="true">
              {isTiled ? `${value}\u200b` : ""}
            </div>
            <textarea
              ref={area}
              id={id}
              dir={directionOf(value)}
              value={value}
              placeholder={placeholder}
              spellCheck={false}
              autoComplete="off"
              autoCapitalize="off"
              onChange={(event) => onChange(event.target.value)}
              // The sample is only there to show how it works. Typing replaces it.
              onFocus={(event) => isLarge && isSample(value) && event.target.select()}
              onSelect={(event) => onPlace?.(event.currentTarget.selectionStart)}
            />
          </div>
        </div>
      </div>
      {children}
    </div>
  );
}
