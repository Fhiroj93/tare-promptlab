import type { CSSProperties } from "react";
import { GROUPS, type Group } from "@/lib/review/types";
import type { Review } from "@/lib/review/review";

const groups = Object.keys(GROUPS) as Group[];

/** The score as a set of weights. A weight is solid as far as its points are earned, and hollow above. */
export function Weights({ kept, score }: Pick<Review, "kept" | "score">) {
  return (
    <ul className="weights" data-off={score === null || undefined}>
      {groups.map((group) => {
        const { name, most, says } = GROUPS[group];
        const points = score === null ? 0 : kept[group];
        return (
          <li key={group} style={{ "--most": most, "--kept": points / most } as CSSProperties} title={says}>
            <svg viewBox="0 0 100 112" aria-hidden="true">
              <path className="weight-hollow" d="M50 3A14 14 0 0 1 58 28.500V36H80Q88 36 89 44L96 101Q97 109 89 109H11Q3 109 4 101L11 44Q12 36 20 36H42V28.500A14 14 0 0 1 50 3Z" />
              <path className="weight-solid" d="M50 3A14 14 0 0 1 58 28.500V36H80Q88 36 89 44L96 101Q97 109 89 109H11Q3 109 4 101L11 44Q12 36 20 36H42V28.500A14 14 0 0 1 50 3Z" />
            </svg>
            <span>
              {name} <b>{score === null ? "-" : points}</b>
              <span className="sr-only"> of {most}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
