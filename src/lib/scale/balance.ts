import type { Weighing } from "@/lib/tokens/types";
import { FrameLoop } from "./frame-loop";
import { Heap } from "./heap";
import { painterFor, type Painter } from "./painter";
import { prefersCalm, Spring } from "./spring";
import { SCALE } from "./stage";

/** How far a bowl can go up or down, in units of the bowl drawing. */
const TRAVEL = 52;
/** Tiles per bowl. Two heaps share the time of one frame. */
const MOST = 60;

export interface BalanceParts {
  canvas: HTMLCanvasElement;
  bowls: readonly [HTMLElement, HTMLElement];
  needle: HTMLElement;
}

export interface Load {
  weighing: Weighing;
  text: string;
  tokens: number;
}

/** -1: all the weight is left. 1: all right. Small differences are shown a little larger, so that you can see them. */
export function tiltOf(left: number, right: number): number {
  const most = Math.max(left, right);
  if (!most || left === right) return 0;
  const part = (right - left) / most;
  return Math.sign(part) * Math.min(1, 0.16 + Math.abs(part) * 1.1);
}

/** Two bowls that go up and down against each other, with a needle between them. */
export class BalanceStage {
  private readonly heaps = [new Heap(SCALE.bowl, MOST), new Heap(SCALE.bowl, MOST)] as const;
  private readonly spring = new Spring(0, 42, 3.6);
  private readonly loop = new FrameLoop((seconds) => this.tick(seconds));
  private readonly brush: CanvasRenderingContext2D;
  private readonly sizes = new ResizeObserver(() => this.measure());
  private readonly theme = new MutationObserver(() => this.refresh());
  private painter: Painter;
  private loads: readonly [Load, Load] | null = null;
  private places = [
    { x: 0, y: 0, unit: 1 },
    { x: 0, y: 0, unit: 1 },
  ];
  private sharp = 1;
  private isGone = false;

  constructor(private readonly parts: BalanceParts) {
    this.brush = parts.canvas.getContext("2d") as CanvasRenderingContext2D;
    this.painter = painterFor(parts.bowls[0]);
    this.sizes.observe(parts.canvas);
    this.theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    this.measure();
    document.fonts.ready.then(() => !this.isGone && this.refresh());
  }

  destroy() {
    this.isGone = true;
    this.sizes.disconnect();
    this.theme.disconnect();
    this.loop.destroy();
  }

  show(loads: readonly [Load, Load]) {
    const last = this.loads;
    this.loads = loads;
    loads.forEach((load, i) => {
      if (last?.[i].weighing !== load.weighing) this.heaps[i].show(load.weighing, load.text, this.painter, null);
    });
    if (prefersCalm()) {
      for (const heap of this.heaps) heap.settle();
      this.spring.rest(tiltOf(loads[0].tokens, loads[1].tokens));
    }
    this.loop.wake();
  }

  private refresh() {
    this.painter = painterFor(this.parts.bowls[0]);
    for (const heap of this.heaps) heap.forgetPictures();
    this.loop.wake();
  }

  private measure() {
    const { canvas, bowls } = this.parts;
    const sharp = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(canvas.clientWidth * sharp);
    canvas.height = Math.round(canvas.clientHeight * sharp);
    this.sharp = sharp;
    // Offsets do not change when a bowl moves, because it is moved with a transform.
    this.places = bowls.map((bowl) => ({ x: bowl.offsetLeft - canvas.offsetLeft, y: bowl.offsetTop - canvas.offsetTop, unit: bowl.offsetWidth / SCALE.width || 1 }));
    this.loop.wake();
  }

  private tick(seconds: number): boolean {
    const { heaps, spring, loads } = this;
    const isMoving = heaps.map((heap) => heap.advance(seconds)).some(Boolean);
    if (loads) spring.goal = tiltOf(loads[0].tokens * heaps[0].arrived, loads[1].tokens * heaps[1].arrived);
    spring.advance(seconds);
    const isStill = spring.isStill(0.002) && !isMoving;
    if (isStill) spring.rest();
    this.draw();
    return !isStill;
  }

  private draw() {
    const { brush, parts, places, sharp, heaps, painter } = this;
    const tilt = Math.max(-1.12, Math.min(1.12, this.spring.value));
    parts.needle.style.transform = `rotate(${(tilt * 34).toFixed(2)}deg)`;
    brush.clearRect(0, 0, parts.canvas.width, parts.canvas.height);
    places.forEach(({ x, y, unit }, i) => {
      const sink = (i ? tilt : -tilt) * TRAVEL;
      parts.bowls[i].style.transform = `translate3d(0,${(sink * unit).toFixed(2)}px,0)`;
      heaps[i].draw(brush, painter, unit * sharp, x * sharp, y * sharp, sink);
    });
  }
}
