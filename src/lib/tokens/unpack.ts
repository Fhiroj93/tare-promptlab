import type { Packed } from "./at-build";
import type { Weighing } from "./types";

export const unpack = ({ ids, starts, ends, kinds, rest }: Packed): Weighing => ({
  ...rest,
  ids: Uint32Array.from(ids),
  starts: Uint32Array.from(starts),
  ends: Uint32Array.from(ends),
  kinds: Uint8Array.from(kinds),
});
