/** The context window has a hundred places, so one place is one percent. */
export const PLACES = 100;
/** Smaller than this cannot be seen, and even a tiny prompt is really in there. */
const SMALLEST = 0.2;

export interface Place {
  /** Which part lies here. When several share a place, the largest. Null when it is empty. */
  kind: number | null;
  /** Width of the piece, 0 to 1. Its area shows how full the place is. */
  size: number;
}

/** Puts the parts one after another into the box. What does not fit any more is left out. */
export function fillBox(parts: readonly number[], window: number): Place[] {
  const one = window / PLACES;
  let sum = 0;
  const edges = parts.map((part) => ({ from: sum, to: (sum += part) }));
  return Array.from({ length: PLACES }, (_, i) => {
    let [kind, most, filled]: [number | null, number, number] = [null, 0, 0];
    edges.forEach(({ from, to }, part) => {
      const here = Math.min(to, (i + 1) * one) - Math.max(from, i * one);
      if (here <= 0) return;
      filled += here;
      if (here > most) [kind, most] = [part, here];
    });
    return { kind, size: kind === null ? 0 : Math.max(SMALLEST, Math.sqrt(filled / one)) };
  });
}
