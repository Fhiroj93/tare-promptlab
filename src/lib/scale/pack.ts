/** What lies in the bowl for a weight. The numbers always add up to the weight. */
export interface Pack {
  /** Sealed packs, biggest first: [size, how many]. */
  packs: { size: number; count: number }[];
  /** One open bag with what is left and is too much to show as tiles. */
  open: number;
  /** The last tokens of the text, one tile each. */
  loose: number;
}

export const SIZES = [100_000, 10_000, 1_000, 100] as const;

/** `most` is how many single tiles have room. A phone has a smaller bowl. */
export function pack(tokens: number, most = 99): Pack {
  const packs: Pack["packs"] = [];
  let left = tokens;
  if (tokens >= 100) {
    for (const size of SIZES) {
      const count = Math.floor(left / size);
      if (count) packs.push({ size, count });
      left -= count * size;
    }
  }
  // With heavy packs in the bowl, a hundred tiny tiles on top would only be noise.
  const room = tokens >= 10_000 ? 0 : tokens >= 1000 ? Math.min(24, most) : most;
  const loose = Math.min(left, room);
  return { packs, open: left - loose, loose };
}

export const weightOf = ({ packs, open, loose }: Pack) => packs.reduce((sum, { size, count }) => sum + size * count, open + loose);
