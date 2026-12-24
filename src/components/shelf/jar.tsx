import type { CSSProperties } from "react";

/** A glass jar, filled as high as the prompt is heavy. */
export function Jar({ name, tokens, most, onOpen }: { name: string; tokens: number; most: number; onOpen: () => void }) {
  return (
    <button type="button" className="jar" onClick={onOpen} style={{ "--fill": Math.max(0.12, Math.min(1, tokens / most)) } as CSSProperties}>
      <span className="jar-glass" aria-hidden="true">
        <i />
      </span>
      <span className="jar-label">
        <b>{name}</b>
        <span>{tokens} tokens</span>
      </span>
    </button>
  );
}
