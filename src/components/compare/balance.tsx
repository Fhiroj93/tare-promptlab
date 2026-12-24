"use client";

import { useEffect, useRef, useState } from "react";
import { BowlArt } from "@/components/scale/scale-art";
import { whole } from "@/lib/prices";
import { BalanceStage, type Load } from "@/lib/scale/balance";

const TICKS = [-34, -25.5, -17, -8.5, 0, 8.5, 17, 25.5, 34];
const PIVOT = 356;

/** A counter balance. The heavier prompt goes down. */
export function Balance({ left, right, says }: { left: Load; right: Load; says: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [first, second] = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  const needle = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<BalanceStage | null>(null);

  useEffect(() => {
    if (!canvas.current || !first.current || !second.current || !needle.current) return;
    const next = new BalanceStage({ canvas: canvas.current, bowls: [first.current, second.current], needle: needle.current });
    setStage(next);
    return () => next.destroy();
  }, [first, second]);

  useEffect(() => stage?.show([left, right]), [stage, left, right]);

  return (
    <div className="balance">
      <div ref={first} className="balance-bowl">
        <BowlArt stem={204} />
      </div>
      <div ref={second} className="balance-bowl">
        <BowlArt stem={204} />
      </div>
      <svg className="balance-base" viewBox="0 0 1000 470" aria-hidden="true">
        <path className="art-body" d="M70 470Q60 470 63 460L82 392Q86 376 104 376H330Q352 262 500 262T670 376H896Q914 376 918 392L937 460Q940 470 930 470Z" />
        <path className="art-line" d="M81 459L98 398Q101 388 112 388H340Q360 274 500 274T660 388H888Q899 388 902 398L919 459Z" />
        <path className="art-face" d="M394 372A106 92 0 0 1 606 372Z" />
        {TICKS.map((angle) => (
          <path key={angle} className="balance-tick" d="M500 288V300" transform={`rotate(${angle} 500 ${PIVOT})`} strokeWidth={angle ? 2.5 : 5} />
        ))}
      </svg>
      <div ref={needle} className="balance-needle">
        <svg viewBox="480 0 40 470" aria-hidden="true">
          <path d={`M495 ${PIVOT + 6}L499 296H501L505 ${PIVOT + 6}Z`} />
          <circle cx="500" cy={PIVOT + 4} r="11" />
        </svg>
      </div>
      <canvas ref={canvas} className="air" aria-hidden="true" />
      <p className="balance-weight">
        <b>{whole(left.tokens)}</b>
        <span>{says}</span>
        <b>{whole(right.tokens)}</b>
      </p>
    </div>
  );
}
