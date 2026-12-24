import { SWEEP, ticks } from "@/lib/scale/dial";

/*
 * The drawing of the scale, 600 units wide and 640 high. Two half discs: a bowl that stands on a dial.
 * The numbers for the inside of the bowl are also in src/lib/scale/stage.ts, where the tiles are kept in it.
 */
const PIVOT = { x: 300, y: 556 };
const round = (value: number) => Math.round(value * 100) / 100;
const at = (angle: number, radius: number) => {
  const turn = (angle * Math.PI) / 180;
  return [round(PIVOT.x + Math.sin(turn) * radius), round(PIVOT.y - Math.cos(turn) * radius)] as const;
};

/** `stem` is the length of the post under the bowl. On the balance it has to reach into the case. */
export function BowlArt({ stem = 64 }: { stem?: number }) {
  return (
    <svg viewBox="0 0 600 360" aria-hidden="true">
      <path className="art-body" d={`M274 296h52v${stem}h-52z`} />
      <path className="art-lit" d={`M284 306h7v${stem - 10}h-7z`} />
      <path className="art-inside" d="M20 92A280 204 0 0 0 580 92Z" />
      <path className="art-shine" d="M46 104A256 184 0 0 0 214 266" />
      <path className="art-body" d="M4 92A296 220 0 0 0 596 92L574 92A274 198 0 0 1 26 92Z" />
      <path className="art-line" d="M14.500 104A286 210 0 0 0 585.500 104" />
      <rect className="art-body" x="0" y="80" width="31" height="20" rx="10" />
      <rect className="art-body" x="569" y="80" width="31" height="20" rx="10" />
      <path className="art-body" d="M238 306h124l-12 14H250Z" />
    </svg>
  );
}

export function DialArt({ full }: { full: number }) {
  return (
    <svg viewBox="0 0 600 640" aria-hidden="true">
      <path className="art-body" d="M256 340h88l8 18H248Z" />
      <path className="art-body" d="M72 560V556A228 228 0 0 1 528 556V560Z" />
      <path className="art-line" d="M86.500 556A213.500 213.500 0 0 1 513.500 556" />
      <path className="art-face" d="M98 560V556A202 202 0 0 1 502 556V560Z" />
      {/* Light that falls on the glass. */}
      <path className="art-glass" d="M330 356.300A202 202 0 0 1 398.500 379.600L300 560H222Z" />
      <path className="art-glass" d="M414 389A202 202 0 0 1 432 402L336 560H318Z" />
      <text className="art-maker" x="300" y="470" textAnchor="middle">
        Tare
      </text>
      {/* A new key makes the browser build new numbers, and they turn into view like a second dial plate. */}
      <g key={full} className="art-ticks">
        {ticks(full).map(({ angle, isLong }) => {
          const [x1, y1] = at(angle, 191);
          const [x2, y2] = at(angle, isLong ? 170 : 180);
          return <path key={angle} d={`M${x1} ${y1}L${x2} ${y2}`} strokeWidth={isLong ? 4 : 1.6} />;
        })}
        {ticks(full)
          .filter((tick) => tick.label)
          .map(({ angle, label }) => (
            <text key={angle} textAnchor="middle" transform={`rotate(${round(angle)} ${PIVOT.x} ${PIVOT.y})`} x={PIVOT.x} y={PIVOT.y - 137}>
              {label}
            </text>
          ))}
      </g>
    </svg>
  );
}

export function NeedleArt() {
  return (
    <svg viewBox="0 0 600 640" aria-hidden="true">
      <path d="M293.500 556L298 404.500A9 9 0 1 1 302 404.500L306.500 556Z M300 391.200A4.800 4.800 0 1 0 300 400.800A4.800 4.800 0 1 0 300 391.200Z" fillRule="evenodd" />
      <path d="M298.200 388L300 366L301.800 388Z" />
    </svg>
  );
}

export function PlinthArt() {
  return (
    <svg viewBox="0 0 600 640" aria-hidden="true">
      <circle className="art-body" cx="300" cy="556" r="27" />
      <circle className="art-line" cx="300" cy="556" r="18" />
      <path className="art-body" d="M50 552H550Q556 552 557 558L572 632Q573 640 565 640H35Q27 640 28 632L43 558Q44 552 50 552Z" />
      <path className="art-line" d="M55 560.500H545Q548.500 560.500 549.300 564L562.500 628Q563 631.500 559.500 631.500H40.500Q37 631.500 37.500 628L50.700 564Q51.500 560.500 55 560.500Z" />
    </svg>
  );
}

export const startAngle = `rotate(${-SWEEP}deg)`;
