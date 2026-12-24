import { partOf } from "@/lib/tokens/cut";
import { onTile } from "@/lib/tokens/show";
import { NOTHING, type Kind, type Weighing } from "@/lib/tokens/types";
import { box, Boxes, holds, resize, type Bowl, type Box } from "./boxes";
import { pack } from "./pack";
import type { Look, Painter } from "./painter";

/** Where a word stands on the page, in units of the drawing. */
export interface Place {
  x: number;
  y: number;
  height: number;
}
type Locate = (start: number, end: number) => Place | null;

type State = "waiting" | "flying" | "lying" | "leaving";

interface Item {
  name: string;
  /** Place of its token in the text. Only for tiles. */
  index: number;
  weight: number;
  look: Look;
  size: [number, number];
  body: Box;
  state: State;
  /** Seconds in this state, or seconds left to wait. */
  time: number;
  hasLanded: boolean;
  /** 0 to 1 while a sealed bag pops up. */
  grown: number;
  from: Place | null;
  flight: { x: number; y: number; vx: number; vy: number; turn: number; length: number; small: number } | null;
  /** Where it goes when it leaves: up and away, or into a bag. */
  into: { x: number; y: number } | null;
  picture: { canvas: HTMLCanvasElement; scale: number } | null;
}

const FALL = 2100;
const LEAVE = 0.3;
/** How far a tile sinks into the air above the bowl before the physics takes over. */
const ENTRY = 34;
const LARGEST = 1.25;
const SMALLEST = 0.4;

/** Everything that lies in one bowl, and everything on its way in or out. */
export class Heap {
  private items: Item[] = [];
  private readonly boxes: Boxes;
  private weighing: Weighing = NOTHING;
  private next = 1;
  /** Tiles are large while there are few of them. */
  private scale = LARGEST;
  private goal = LARGEST;
  private readonly room: number;
  private hovered: Item | null = null;

  constructor(
    private readonly bowl: Bowl,
    private readonly most: number,
  ) {
    this.boxes = new Boxes(bowl);
    // How much the bowl holds, with the gaps between tiles and a low heap above the rim.
    this.room = (Math.PI * bowl.a * bowl.b * 0.5) * 0.94;
  }

  /** The weight that has arrived in the bowl, as a share of all of it. */
  get arrived(): number {
    if (!this.weighing.count) return 0;
    let sum = 0;
    for (const item of this.items) if (item.hasLanded && item.state === "lying") sum += item.weight;
    return Math.min(1, sum / this.weighing.count);
  }

  show(weighing: Weighing, text: string, painter: Painter, locate: Locate | null) {
    const before = this.weighing;
    this.weighing = weighing;
    const plan = pack(weighing.count, this.most);
    const firstLoose = weighing.count - plan.loose;

    // The start and the end of the text that stayed the same.
    const shortest = Math.min(before.count, weighing.count);
    let head = 0;
    while (head < shortest && before.ids[head] === weighing.ids[head]) head++;
    let tail = 0;
    while (tail < shortest - head && before.ids[before.count - 1 - tail] === weighing.ids[weighing.count - 1 - tail]) tail++;
    const shift = weighing.count - before.count;
    const gone = before.count - tail - head;
    const fresh = weighing.count - tail - head;

    const kept = new Map<number, Item>();
    const merged: Item[] = [];
    for (const item of this.items) {
      if (item.index < 0 || item.state === "leaving") continue;
      let index = item.index < head ? item.index : item.index >= before.count - tail ? item.index + shift : -1;
      // While someone types, the last piece changes with every letter. The same tile stays and only its text changes.
      const change = item.index - head;
      if (index === -1 && gone <= 3 && fresh <= 3 && change < fresh) index = head + change;
      if (index === -1) this.leave(item, null);
      else if (index < firstLoose) merged.push(item);
      else {
        item.index = index;
        kept.set(index, item);
      }
    }

    const added: Item[] = [];
    for (let index = firstLoose; index < weighing.count; index++) {
      const [start, end] = [weighing.starts[index], weighing.ends[index]];
      const look: Look = { type: "tile", text: onTile(text.slice(start, end)), id: weighing.ids[index], kind: weighing.kinds[index] as Kind, part: partOf(weighing, index) };
      const known = kept.get(index);
      if (known) {
        if (known.look.type !== "tile" || known.look.id !== look.id || known.look.text !== look.text || known.look.kind !== look.kind) this.repaint(known, look, painter);
        continue;
      }
      added.push(this.create(`tile-${this.next}`, index, 1, look, painter, locate?.(start, end) ?? null));
    }

    const wanted = new Map<string, { look: Look; weight: number }>();
    for (const { size, count } of plan.packs) for (let i = 0; i < count; i++) wanted.set(`pack-${size}-${i}`, { look: { type: "pack", size }, weight: size });
    if (plan.open) wanted.set("open", { look: { type: "open", count: plan.open }, weight: plan.open });
    for (const item of this.items) {
      if (item.index >= 0 || item.state === "leaving") continue;
      const same = wanted.get(item.name);
      if (!same) {
        this.leave(item, null);
        continue;
      }
      wanted.delete(item.name);
      if (item.weight !== same.weight) {
        item.weight = same.weight;
        this.repaint(item, same.look, painter);
      }
    }
    const middle = merged.length > 4 ? { x: merged.reduce((sum, item) => sum + item.body.x, 0) / merged.length, y: merged.reduce((sum, item) => sum + item.body.y, 0) / merged.length } : null;
    for (const item of merged) this.leave(item, middle);
    for (const [name, { look, weight }] of wanted) {
      const item = this.create(name, -1, weight, look, painter, null);
      if (middle) {
        // The tiles that were just pulled together are now in this bag.
        Object.assign(item.body, middle);
        item.grown = 0.35;
        item.time = LEAVE * 0.7;
        item.state = "waiting";
        item.from = { ...middle, height: 0 };
      } else {
        added.push(item);
      }
    }
    // Heavy things first, then tile by tile in reading order, all within about a second.
    const gap = Math.min(0.05, 0.95 / Math.max(1, added.length));
    added.sort((a, b) => b.weight - a.weight).forEach((item, i) => (item.time = i * gap));

    const area = this.items.reduce((sum, item) => sum + (item.state === "leaving" ? 0 : item.size[0] * item.size[1]), 0);
    this.goal = Math.min(LARGEST, Math.max(SMALLEST, Math.sqrt(this.room / Math.max(1, area))));
    if (!this.items.some((item) => item.state === "lying")) this.scale = this.goal;
  }

  /** Puts everything in its place at once, for visitors who prefer less motion. */
  settle() {
    this.items = this.items.filter((item) => item.state !== "leaving");
    this.scale = this.goal;
    this.items.forEach((item, i) => {
      if (item.state === "lying") return;
      item.body.x = this.bowl.x + this.bowl.a * 0.62 * Math.sin(i * 2.4);
      item.body.y = this.bowl.rim - 20 - i * 9;
      item.grown = 1;
      this.enter(item);
    });
    for (const item of this.items) this.fit(item);
    this.boxes.wake();
    for (let i = 0; i < 420 && !this.boxes.isStill; i++) this.boxes.advance(1 / 60);
    for (const item of this.items) item.hasLanded = true;
  }

  /** Moves everything forward in time. Returns false when nothing moves any more. */
  advance(seconds: number): boolean {
    let isBusy = false;
    if (Math.abs(this.goal - this.scale) > 0.002) {
      this.scale += (this.goal - this.scale) * Math.min(1, seconds * 7);
      for (const item of this.items) this.fit(item);
      this.boxes.wake();
      isBusy = true;
    }
    for (const item of this.items) {
      if (item.state === "waiting") {
        isBusy = true;
        item.time -= seconds;
        if (item.time <= 0) this.start(item);
      } else if (item.state === "flying" && item.flight) {
        isBusy = true;
        item.time += seconds;
        const { flight, body } = item;
        const time = Math.min(item.time, flight.length);
        body.x = flight.x + flight.vx * time;
        body.y = flight.y + flight.vy * time + 0.5 * FALL * time * time;
        body.angle = flight.turn * (time / flight.length);
        if (item.time >= flight.length) {
          body.vx = flight.vx;
          body.vy = flight.vy + FALL * flight.length;
          body.spin = flight.turn * 2;
          this.enter(item);
        }
      } else if (item.state === "leaving") {
        isBusy = true;
        item.time += seconds;
      } else if (item.state === "lying") {
        if (item.grown < 1) {
          item.grown = Math.min(1, item.grown + seconds * 5);
          this.fit(item);
          this.boxes.wake();
          isBusy = true;
        }
        if (!item.hasLanded) {
          item.time += seconds;
          // It fell, and now something holds it.
          if (item.body.vy < 120 || item.time > 0.5) item.hasLanded = true;
          isBusy = true;
        }
      }
    }
    this.items = this.items.filter((item) => item.state !== "leaving" || item.time < LEAVE);
    this.boxes.advance(seconds);
    return isBusy || !this.boxes.isStill;
  }

  /** `unit` is pixels per unit, `x` and `y` the corner of the drawing on the canvas, `sink` how far the bowl hangs down. */
  draw(brush: CanvasRenderingContext2D, painter: Painter, unit: number, x: number, y: number, sink: number) {
    let repaints = 0;
    for (const item of this.items) {
      if (item.state === "waiting") continue;
      const { body } = item;
      let size = this.scale * item.grown;
      let [px, py] = [body.x, body.y + (item.state === "lying" ? sink : 0)];
      let { angle } = body;
      let alpha = 1;
      if (item.state === "flying" && item.flight) {
        const share = item.time / item.flight.length;
        size *= item.flight.small + (1 - item.flight.small) * Math.min(1, share * 1.3);
      } else if (item.state === "leaving") {
        const share = Math.min(1, item.time / LEAVE);
        const eased = share * share;
        if (item.into) {
          px += (item.into.x - px) * eased;
          py += (item.into.y - body.y) * eased;
          size *= 1 - 0.7 * eased;
        } else {
          py -= 130 * (1 - (1 - share) ** 2);
          angle *= 1 - share;
          alpha = 1 - eased;
        }
      } else if (item === this.hovered) {
        size *= 1.08;
      }
      const sharp = this.scale * unit;
      const old = item.picture;
      if (!old || ((sharp / old.scale > 1.12 || sharp / old.scale < 0.72) && repaints < 10)) {
        item.picture = { canvas: painter.paint(item.look, sharp), scale: sharp };
        if (old) repaints++;
      }
      const picture = (item.picture as NonNullable<Item["picture"]>).canvas;
      const width = item.size[0] * size * unit;
      const height = item.size[1] * size * unit;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      brush.setTransform(cos, sin, -sin, cos, x + px * unit, y + py * unit);
      brush.globalAlpha = alpha;
      brush.drawImage(picture, -width / 2, -height / 2, width, height);
    }
    brush.setTransform(1, 0, 0, 1, 0, 0);
    brush.globalAlpha = 1;
  }

  /** The box around everything that is drawn, in units: left, top, right, bottom. */
  bounds(): [number, number, number, number] | null {
    const area: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const { state, body, into } of this.items) {
      if (state === "waiting") continue;
      const reach = (Math.hypot(body.hw, body.hh) || 40) * 1.12 + 4;
      const up = state === "leaving" && !into ? 134 : 0;
      area[0] = Math.min(area[0], body.x - reach, (into?.x ?? body.x) - reach);
      area[1] = Math.min(area[1], body.y - reach - up, (into?.y ?? body.y) - reach);
      area[2] = Math.max(area[2], body.x + reach, (into?.x ?? body.x) + reach);
      area[3] = Math.max(area[3], body.y + reach + 40, (into?.y ?? body.y) + reach);
    }
    return area[0] === Infinity ? null : area;
  }

  /** The colours or the sharpness changed, so every picture has to be painted again. */
  forgetPictures() {
    for (const item of this.items) item.picture = null;
  }

  /** What lies under a point, topmost first. */
  at(x: number, y: number): { look: Look; index: number; body: Box } | null {
    return this.items.findLast((item) => item.state === "lying" && holds(item.body, x, y, 3)) ?? null;
  }

  hover(body: Box | null): boolean {
    const next = this.items.find((item) => item.body === body) ?? null;
    if (next === this.hovered) return false;
    this.hovered = next;
    return true;
  }

  hold(body: Box | null, x = 0, y = 0) {
    if (body) {
      this.boxes.held = { item: body, x, y };
      this.boxes.wake();
    } else if (this.boxes.held) {
      const { item } = this.boxes.held;
      this.boxes.held = null;
      this.boxes.wake();
      const { bowl } = this;
      const isOut = item.y > bowl.rim ? Math.hypot((item.x - bowl.x) / bowl.a, (item.y - bowl.rim) / bowl.b) > 1 : Math.abs(item.x - bowl.x) > bowl.a - 10;
      const lost = isOut && this.items.find((other) => other.body === item);
      if (lost) {
        // Dropped next to the scale: it jumps back into the bowl.
        this.boxes.remove(item);
        lost.from = { x: item.x, y: item.y, height: item.hh * 2 };
        this.start(lost);
      }
    }
  }

  carry(x: number, y: number) {
    if (this.boxes.held) Object.assign(this.boxes.held, { x, y });
  }

  get isHeld() {
    return this.boxes.held !== null;
  }

  knock(strength: number) {
    this.boxes.knock(strength);
  }

  private create(name: string, index: number, weight: number, look: Look, painter: Painter, from: Place | null): Item {
    const size = painter.sizeOf(look);
    const item: Item = { name, index, weight, look, size, body: box(this.next++, 0, 0, size[0], size[1]), state: "waiting", time: 0, hasLanded: false, grown: 1, from, flight: null, into: null, picture: null };
    this.fit(item);
    this.items.push(item);
    return item;
  }

  private repaint(item: Item, look: Look, painter: Painter) {
    item.look = look;
    item.size = painter.sizeOf(look);
    item.picture = null;
    this.fit(item);
    if (item.state === "lying") this.boxes.wake();
  }

  private fit({ body, size, grown }: Item) {
    resize(body, size[0] * this.scale * grown, size[1] * this.scale * grown);
  }

  /** Leaves its word on an arc that ends above the bowl. Without a word it falls from above. */
  private start(item: Item) {
    const { bowl } = this;
    const { body, from } = item;
    if (item.grown < 1) {
      body.vx = body.vy = 0;
      return this.enter(item);
    }
    const aim = Math.sin(body.key * 2.399) * bowl.a * (item.weight > 1 ? 0.42 : 0.6);
    const [x, y] = from ? [from.x, from.y] : [bowl.x + aim * 0.9, Math.min(-90, bowl.rim - 300)];
    const [toX, toY] = [bowl.x + aim, bowl.rim - ENTRY];
    // From above it simply falls. From the side it needs enough time for a good arc.
    const length = from ? Math.min(0.78, 0.5 + Math.hypot(toX - x, toY - y) / 3400) : Math.sqrt((2 * (toY - y)) / FALL);
    item.flight = {
      x,
      y,
      vx: (toX - x) / length,
      vy: (toY - y - 0.5 * FALL * length * length) / length,
      turn: Math.sin(body.key * 78.2) * (item.weight > 1 ? 0.25 : 0.9),
      length,
      small: from?.height ? Math.min(1.4, from.height / (item.size[1] * this.scale)) : 1,
    };
    item.state = "flying";
    item.time = 0;
    item.hasLanded = false;
    this.items.splice(this.items.indexOf(item), 1);
    this.items.push(item);
  }

  private enter(item: Item) {
    item.state = "lying";
    item.time = 0;
    this.fit(item);
    this.boxes.add(item.body);
  }

  private leave(item: Item, into: Item["into"]) {
    if (item.state === "lying") this.boxes.remove(item.body);
    // It never showed itself, so there is nothing to see it go.
    item.time = item.state === "waiting" ? LEAVE : 0;
    item.state = "leaving";
    item.into = into;
  }
}
