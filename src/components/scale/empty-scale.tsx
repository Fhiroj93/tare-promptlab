import { BowlArt, DialArt, NeedleArt, PlinthArt, startAngle } from "./scale-art";

/** The scale with nothing on it, for pages that are not there. */
export function EmptyScale() {
  return (
    <div className="scale" aria-hidden="true">
      <div className="scale-layer">
        <BowlArt />
      </div>
      <div className="scale-layer">
        <DialArt full={50} />
      </div>
      <div className="scale-layer scale-needle" style={{ transform: startAngle }}>
        <NeedleArt />
      </div>
      <div className="scale-layer">
        <PlinthArt />
      </div>
      <p className="scale-weight">
        <b>0</b> <span>tokens</span>
      </p>
    </div>
  );
}
