import { whole } from "@/lib/prices";
import type { Weighing } from "@/lib/tokens/types";
import type { Bowl, Box } from "./boxes";
import { SWEEP } from "./dial";
import { FrameLoop } from "./frame-loop";
import { Heap } from "./heap";
import { painterFor, type Look, type Painter } from "./painter";
import { prefersCalm, Spring } from "./spring";

/** Size of the drawing of the scale, and where the inside of its bowl is. The drawing in scale-art.tsx uses the same numbers. */
export const SCALE = { width: 600, height: 640, bowl: { x: 300, rim: 92, a: 274, b: 198 } satisfies Bowl, sink: 20 };

export interface StageParts {
  /** The box of the drawing, 600 units wide. */
  scale: HTMLElement;
  /** Covers the area in which tiles may fly. */
  canvas: HTMLCanvasElement;
  bowl: HTMLElement;
  needle: HTMLElement;
  number: HTMLElement;
  /** The paper tag that tells what the tile under the pointer is. */
  tag: HTMLElement | null;
}

export interface Showing {
  weighing: Weighing;
  text: string;
  /** What the scale says. For other makers this is not the number of tiles. */
  tokens: number;
  /** The end of the dial. */
  full: number;
  /** Finds a part of the text on the page, in pixels of the window. */
  locate: ((start: number, end: number) => DOMRect | null) | null;
}

/** Owns everything that moves on the scale. React only tells it what to weigh. */
export class ScaleStage {
  private readonly heap: Heap;
  private painter: Painter;
  private readonly brush: CanvasRenderingContext2D;
  private readonly loop = new FrameLoop((seconds) => this.tick(seconds));
  /** One spring for the bowl and the needle, because in a real scale they are one piece. 1 is the end of the dial. */
  private readonly spring = new Spring(0, 60, 5);
  private readonly count = new Spring(0, 170, 26);
  private readonly stop = new AbortController();
  private readonly sizes: ResizeObserver;
  private readonly theme = new MutationObserver(() => this.refresh());
  private showing: Showing | null = null;
  private press = 0;
  private unit = 1;
  private left = 0;
  private top = 0;
  private sharp = 1;
  private drawn: [number, number, number, number] | null = null;
  private tagTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly parts: StageParts,
    most: number,
  ) {
    this.heap = new Heap(SCALE.bowl, most);
    this.brush = parts.canvas.getContext("2d") as CanvasRenderingContext2D;
    this.painter = painterFor(parts.scale);
    this.sizes = new ResizeObserver(() => this.measure());
    this.sizes.observe(parts.canvas);
    this.sizes.observe(parts.scale);
    this.theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    this.listen();
    this.measure();
    // The tiles are measured with the fonts of the site, so painting waits for them.
    document.fonts.ready.then(() => !this.stop.signal.aborted && this.refresh());
  }

  destroy() {
    this.stop.abort();
    this.sizes.disconnect();
    this.theme.disconnect();
    this.loop.destroy();
    clearTimeout(this.tagTimer);
  }

  show(next: Showing) {
    const last = this.showing;
    this.showing = next;
    this.count.goal = next.tokens;
    if (last?.weighing !== next.weighing) {
      const { locate } = next;
      this.measure();
      const box = this.parts.scale.getBoundingClientRect();
      this.heap.show(next.weighing, next.text, this.painter, locate && ((start, end) => {
        const found = locate(start, end);
        return found && { x: (found.x + found.width / 2 - box.x) / this.unit, y: (found.y + found.height / 2 - box.y) / this.unit, height: found.height / this.unit };
      }));
    }
    if (prefersCalm()) {
      this.heap.settle();
      this.spring.rest(next.tokens / next.full);
      this.count.rest();
    }
    this.loop.wake();
  }

  private refresh() {
    this.painter = painterFor(this.parts.scale);
    this.heap.forgetPictures();
    this.loop.wake();
  }

  private measure() {
    const { canvas, scale } = this.parts;
    const area = canvas.getBoundingClientRect();
    const box = scale.getBoundingClientRect();
    // More than two pixels per pixel cannot be seen and costs phones a lot.
    const sharp = Math.min(2, devicePixelRatio || 1);
    const [width, height] = [Math.round(area.width * sharp), Math.round(area.height * sharp)];
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      this.drawn = null;
    }
    this.sharp = sharp;
    this.unit = box.width / SCALE.width || 1;
    this.left = box.x - area.x;
    this.top = box.y - area.y;
    this.loop.wake();
  }

  private tick(seconds: number): boolean {
    const { showing, spring, count, heap, press } = this;
    const isMoving = heap.advance(seconds);
    if (showing) spring.goal = (showing.tokens / showing.full) * heap.arrived + press;
    spring.advance(seconds);
    count.advance(seconds);
    const isStill = spring.isStill(0.0004) && count.isStill(0.4) && !isMoving && !heap.isHeld;
    if (isStill) {
      spring.rest();
      count.rest();
    }
    this.draw();
    return !isStill;
  }

  private draw() {
    const { parts, brush, unit, sharp, spring, heap } = this;
    // The hand stops at the pins at both ends of the dial.
    const turn = Math.min(1.045, Math.max(-0.035, spring.value));
    const sink = turn * SCALE.sink;
    parts.needle.style.transform = `rotate(${(-SWEEP + 2 * SWEEP * turn).toFixed(2)}deg)`;
    parts.bowl.style.transform = `translate3d(0,${(sink * unit).toFixed(2)}px,0)`;
    const label = whole(Math.max(0, this.count.value));
    if (parts.number.textContent !== label) parts.number.textContent = label;

    if (this.drawn) brush.clearRect(...this.drawn);
    const area = heap.bounds();
    heap.draw(brush, this.painter, unit * sharp, this.left * sharp, this.top * sharp, sink);
    if (!area) return void (this.drawn = null);
    const [x, y] = [(this.left + area[0] * unit) * sharp - 4, (this.top + area[1] * unit) * sharp - 4];
    this.drawn = [x, y, (area[2] - area[0]) * unit * sharp + 8, (area[3] - area[1]) * unit * sharp + 8];
  }

  /** From the window to units of the bowl. */
  private toUnits({ clientX, clientY }: { clientX: number; clientY: number }) {
    const box = this.parts.scale.getBoundingClientRect();
    return { x: (clientX - box.x) / this.unit, y: (clientY - box.y) / this.unit - Math.max(0, this.spring.value) * SCALE.sink };
  }

  private listen() {
    const { signal } = this.stop;
    const { scale } = this.parts;
    scale.addEventListener("pointermove", (event) => {
      const { x, y } = this.toUnits(event);
      if (this.heap.isHeld) return this.heap.carry(x, y);
      if (event.pointerType === "mouse") this.pointAt(x, y);
    }, { signal });
    scale.addEventListener("pointerdown", (event) => {
      const { x, y } = this.toUnits(event);
      const found = this.heap.at(x, y);
      if (found && event.pointerType === "mouse") {
        scale.setPointerCapture(event.pointerId);
        this.heap.hold(found.body, x, y);
        this.loop.wake();
      } else if (found) {
        this.pointAt(x, y);
        clearTimeout(this.tagTimer);
        this.tagTimer = setTimeout(() => this.pointAt(-1000, -1000), 2600);
      } else if (y < SCALE.bowl.rim + SCALE.bowl.b + 24) {
        // A finger on the bowl weighs something too.
        this.press = 0.3;
        this.loop.wake();
      }
    }, { signal });
    const release = () => {
      if (this.heap.isHeld) this.heap.hold(null);
      if (this.press && !prefersCalm()) this.heap.knock(330);
      this.press = 0;
      this.loop.wake();
    };
    for (const end of ["pointerup", "pointercancel"] as const) addEventListener(end, release, { signal });
    scale.addEventListener("pointerleave", () => this.pointAt(-1000, -1000), { signal });
  }

  private pointAt(x: number, y: number) {
    const found = this.heap.at(x, y);
    if (!this.heap.hover(found?.body ?? null)) return;
    this.parts.scale.style.cursor = found ? "grab" : "";
    this.loop.wake();
    const { tag } = this.parts;
    if (!tag) return;
    tag.hidden = !found;
    if (found) this.writeTag(tag, found);
  }

  private writeTag(tag: HTMLElement, { look, index, body }: { look: Look; index: number; body: Box }) {
    const [first, second] = tag.children;
    if (look.type === "tile") {
      first.textContent = look.part ? `${look.text}, part ${look.part.part} of ${look.part.parts}` : `“${look.text}”`;
      second.textContent = `token ${whole(index + 1)} of ${whole(this.showing?.weighing.count ?? 0)}, id ${look.id}`;
    } else {
      first.textContent = `${whole(look.type === "pack" ? look.size : look.count)} tokens`;
      second.textContent = look.type === "pack" ? "sealed" : "the rest";
    }
    const { unit } = this;
    tag.style.transform = `translate(${(body.x * unit).toFixed(1)}px, ${((body.y - body.hh - 8) * unit).toFixed(1)}px) translate(-50%, -100%)`;
  }
}
