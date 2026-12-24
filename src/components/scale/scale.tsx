"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { fullScale } from "@/lib/scale/dial";
import { ScaleStage, type Showing } from "@/lib/scale/stage";
import { BowlArt, DialArt, NeedleArt, PlinthArt, startAngle } from "./scale-art";

interface Props extends Omit<Showing, "full"> {
  /** A canvas over the whole area in which tiles may fly. It lies outside, because it is larger than the scale. */
  air: RefObject<HTMLCanvasElement | null>;
  size?: "large" | "small";
  /** The number is an estimate, and the scale says so. */
  isAbout?: boolean;
  /** Said to people who cannot see the scale. */
  spoken?: string;
}

/** The counter scale. The drawing is static, everything that moves belongs to ScaleStage. */
export function Scale({ air, weighing, text, tokens, locate, size = "large", isAbout = false, spoken }: Props) {
  const scale = useRef<HTMLDivElement>(null);
  const bowl = useRef<HTMLDivElement>(null);
  const needle = useRef<HTMLDivElement>(null);
  const number = useRef<HTMLElement>(null);
  const tag = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<ScaleStage | null>(null);
  // The stage writes the number, so for React it never changes.
  const [first] = useState(() => new Intl.NumberFormat("en-US").format(tokens));
  const full = fullScale(tokens);

  useEffect(() => {
    const parts = { scale: scale.current, canvas: air.current, bowl: bowl.current, needle: needle.current, number: number.current };
    if (!parts.scale || !parts.canvas || !parts.bowl || !parts.needle || !parts.number) return;
    const isPhone = matchMedia("(max-width: 699px)").matches;
    const next = new ScaleStage({ scale: parts.scale, canvas: parts.canvas, bowl: parts.bowl, needle: parts.needle, number: parts.number, tag: size === "large" ? tag.current : null }, size === "small" ? 40 : isPhone ? 50 : 99);
    setStage(next);
    return () => next.destroy();
  }, [air, size]);

  useEffect(() => {
    stage?.show({ weighing, text, tokens, full, locate });
  }, [stage, weighing, text, tokens, full, locate]);

  return (
    <div ref={scale} className="scale" data-size={size}>
      <div ref={bowl} className="scale-layer scale-bowl">
        <BowlArt />
      </div>
      <div className="scale-layer">
        <DialArt full={full} />
      </div>
      <div ref={needle} className="scale-layer scale-needle" style={{ transform: startAngle }}>
        <NeedleArt />
      </div>
      <div className="scale-layer">
        <PlinthArt />
      </div>
      <p className="scale-weight" aria-hidden="true">
        {isAbout && <span>about</span>} <b ref={number}>{first}</b> <span>{tokens === 1 ? "token" : "tokens"}</span>
      </p>
      {size === "large" && (
        <div ref={tag} className="scale-tag" hidden aria-hidden="true">
          <b />
          <span />
        </div>
      )}
      {spoken && (
        <p className="sr-only" role="status">
          {spoken}
        </p>
      )}
    </div>
  );
}
