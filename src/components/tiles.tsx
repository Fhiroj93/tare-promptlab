import { onTile } from "@/lib/tokens/show";
import { partOf } from "@/lib/tokens/cut";
import type { Weighing } from "@/lib/tokens/types";

/** A short text as a row of tiles, with the number that the model sees. For texts of a few words. */
export function Tiles({ weighing, text, withIds = false, most = 60 }: { weighing: Weighing; text: string; withIds?: boolean; most?: number }) {
  return (
    <span className="tiles">
      {Array.from(weighing.ids.subarray(0, most), (id, i) => {
        const part = partOf(weighing, i);
        return (
          <span key={i} className="tile" data-kind={weighing.kinds[i]}>
            <b>{part ? `${text.slice(weighing.starts[i], weighing.ends[i])} ${part.part}/${part.parts}` : onTile(text.slice(weighing.starts[i], weighing.ends[i]), 24)}</b>
            {withIds && <small>{id}</small>}
          </span>
        );
      })}
      {weighing.count > most && <span className="tile">and {weighing.count - most} more</span>}
    </span>
  );
}
