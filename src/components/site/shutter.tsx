"use client";

import { useRef } from "react";
import { useTheme } from "@/lib/theme";

const EASE_UP = "cubic-bezier(.62,.02,.2,1)";
/** Falls, hits the sill and jumps back twice, a little less each time. */
const FALL = "linear(0, .06 14%, .25 28%, .56 42%, 1 57%, .955 66%, .941 70%, .955 75%, 1 84%, .989 90%, 1)";

/** Day and night. The shop closes with a roller shutter, which then is the wall of the night. */
export function Shutter() {
  const { theme, setTheme } = useTheme();
  const curtain = useRef<HTMLDivElement>(null);
  const isMoving = useRef(false);
  const isNight = theme === "dark";

  async function pull() {
    const sheet = curtain.current;
    const next = isNight ? "light" : "dark";
    if (!sheet || matchMedia("(prefers-reduced-motion: reduce)").matches) return setTheme(next);
    if (isMoving.current) return;
    isMoving.current = true;
    sheet.hidden = false;
    try {
      if (next === "dark") {
        await sheet.animate([{ transform: "translateY(-101%)" }, { transform: "none" }], { duration: 760, easing: FALL, fill: "forwards" }).finished;
        await setTheme(next);
        await sheet.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: "ease-out", fill: "forwards" }).finished;
      } else {
        await sheet.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 130, fill: "forwards" }).finished;
        await setTheme(next);
        await sheet.animate([{ transform: "none" }, { transform: "translateY(-101%)" }], { duration: 720, easing: EASE_UP, fill: "forwards" }).finished;
      }
    } finally {
      for (const animation of sheet.getAnimations()) animation.cancel();
      sheet.hidden = true;
      isMoving.current = false;
    }
  }

  return (
    <>
      <button type="button" className="strap" onClick={() => void pull()} aria-label={isNight ? "Day: open the shutter, light theme" : "Night: close the shutter, dark theme"}>
        <span suppressHydrationWarning>{isNight ? "Day" : "Night"}</span>
      </button>
      <div ref={curtain} className="shutter" hidden aria-hidden="true" />
    </>
  );
}
