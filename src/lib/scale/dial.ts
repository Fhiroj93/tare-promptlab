/** The hand of the dial turns this far to both sides, in degrees from straight up. */
export const SWEEP = 78;

/** Real scales change their gear for heavy goods. The dial goes up to the next round number, with a little room left. */
export function fullScale(tokens: number): number {
  for (let size = 10; ; size *= 10) for (const step of [1, 2, 5]) if (tokens <= size * step * 0.92) return size * step;
}

export const angleOf = (tokens: number, full: number) => -SWEEP + (2 * SWEEP * tokens) / full;

/** 1200 as 1.2k, because a dial has little room. */
function onDial(value: number): string {
  if (value >= 1_000_000) return `${value / 1_000_000}M`;
  return value >= 1000 ? `${value / 1000}k` : String(value);
}

export interface Tick {
  angle: number;
  isLong: boolean;
  label?: string;
}

/** Five numbered steps with ten small ones between them. */
export function ticks(full: number): Tick[] {
  return Array.from({ length: 51 }, (_, i) => {
    const isLong = i % 10 === 0;
    return { angle: angleOf(i, 50), isLong, ...(isLong ? { label: onDial((full / 50) * i) } : {}) };
  });
}
