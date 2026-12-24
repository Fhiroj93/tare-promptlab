/**
 * A small world of boxes that fall into a bowl, pile up and come to rest.
 *
 * It works like the "sequential impulses" method that many games use: find where boxes touch, then push both sides
 * apart a little, many times per step. The pushes are remembered for the next step, which is what makes piles stable.
 * Units are the units of the drawing. Down is positive.
 */
export interface Box {
  x: number;
  y: number;
  angle: number;
  vx: number;
  vy: number;
  spin: number;
  /** Half of the width and the height. */
  hw: number;
  hh: number;
  /** 1 / mass, and 1 / resistance against turning. 0 means that nothing can move it. */
  im: number;
  ii: number;
  key: number;
}

/** The inside of the bowl: the lower half of an ellipse, with straight walls above the rim. */
export interface Bowl {
  x: number;
  rim: number;
  a: number;
  b: number;
}

interface Touch {
  id: number;
  x: number;
  y: number;
  nx: number;
  ny: number;
  gap: number;
  /** Pushes so far: along the normal and along the surface. */
  pn: number;
  pt: number;
  massN: number;
  massT: number;
  bias: number;
}
interface Pair {
  a: Box | null;
  b: Box;
  touches: Touch[];
  seen: number;
}

const GRAVITY = 2100;
const STEP = 1 / 120;
const ROUNDS = 9;
const FRICTION = 0.45;
/** Boxes may sink into each other by this much. Without it a pile never stops trembling. */
const SLOP = 0.35;
const PUSH_OUT = 0.18;
const BOUNCE = 0.16;
/** Slower than this for a while, and the pile counts as resting. */
const STILL_SPEED = 7;
const STILL_SPIN = 0.12;
const STILL_FOR = 0.3;

export function box(key: number, x: number, y: number, width: number, height: number): Box {
  const item: Box = { key, x, y, angle: 0, vx: 0, vy: 0, spin: 0, hw: 0, hh: 0, im: 0, ii: 0 };
  resize(item, width, height);
  return item;
}

export function resize(item: Box, width: number, height: number) {
  item.hw = width / 2;
  item.hh = height / 2;
  const mass = width * height * 0.001;
  item.im = 1 / mass;
  item.ii = 12 / (mass * (width * width + height * height));
}

/* Where two boxes touch. Each box has four sides, numbered from the right one, turning with the angle. */
const NORMALS = [1, 0, 0, 1, -1, 0, 0, -1] as const;

/** How far the nearest corner of `b` is in front of the best side of `a`. */
function bestSide(a: Box, b: Box): { gap: number; side: number } {
  const cos = Math.cos(a.angle);
  const sin = Math.sin(a.angle);
  const cosB = Math.cos(b.angle);
  const sinB = Math.sin(b.angle);
  let gap = -Infinity;
  let side = 0;
  for (let i = 0; i < 4; i++) {
    const nx = NORMALS[i * 2] * cos - NORMALS[i * 2 + 1] * sin;
    const ny = NORMALS[i * 2] * sin + NORMALS[i * 2 + 1] * cos;
    const reach = Math.abs(nx * cosB + ny * sinB) * b.hw + Math.abs(ny * cosB - nx * sinB) * b.hh;
    const distance = (b.x - a.x) * nx + (b.y - a.y) * ny - reach - (i % 2 ? a.hh : a.hw);
    if (distance > gap) {
      gap = distance;
      side = i;
    }
  }
  return { gap, side };
}

function touching(a: Box, b: Box, out: Touch[]) {
  const forA = bestSide(a, b);
  if (forA.gap > 0) return;
  const forB = bestSide(b, a);
  if (forB.gap > 0) return;
  // Staying with one of the two boxes when both fit equally well keeps the pushes of the last step useful.
  const swap = forB.gap > forA.gap * 0.95 + 0.05;
  const [face, other, side] = swap ? [b, a, forB.side] : [a, b, forA.side];
  const cos = Math.cos(face.angle);
  const sin = Math.sin(face.angle);
  const nx = NORMALS[side * 2] * cos - NORMALS[side * 2 + 1] * sin;
  const ny = NORMALS[side * 2] * sin + NORMALS[side * 2 + 1] * cos;
  const [depth, half] = side % 2 ? [face.hh, face.hw] : [face.hw, face.hh];

  // The side of the other box that looks most against the normal.
  const cosO = Math.cos(other.angle);
  const sinO = Math.sin(other.angle);
  let facing = 0;
  let least = Infinity;
  for (let i = 0; i < 4; i++) {
    const dot = (NORMALS[i * 2] * cosO - NORMALS[i * 2 + 1] * sinO) * nx + (NORMALS[i * 2] * sinO + NORMALS[i * 2 + 1] * cosO) * ny;
    if (dot < least) {
      least = dot;
      facing = i;
    }
  }
  const [depthO, halfO] = facing % 2 ? [other.hh, other.hw] : [other.hw, other.hh];
  const mx = NORMALS[facing * 2] * cosO - NORMALS[facing * 2 + 1] * sinO;
  const my = NORMALS[facing * 2] * sinO + NORMALS[facing * 2 + 1] * cosO;
  // Its two ends, seen along the side of the first box.
  const tx = -ny;
  const ty = nx;
  let x1 = other.x + mx * depthO - my * halfO;
  let y1 = other.y + my * depthO + mx * halfO;
  let x2 = other.x + mx * depthO + my * halfO;
  let y2 = other.y + my * depthO - mx * halfO;
  const along1 = (x1 - face.x) * tx + (y1 - face.y) * ty;
  const along2 = (x2 - face.x) * tx + (y2 - face.y) * ty;
  const span = along2 - along1;
  const cutAt = (limit: number): [number, number] => {
    const share = (limit - along1) / span;
    return [x1 + (x2 - x1) * share, y1 + (y2 - y1) * share];
  };
  const [from, to] = [Math.min(along1, along2), Math.max(along1, along2)];
  if (to < -half || from > half) return;
  if (Math.abs(span) > 1e-6) {
    const start = along1 < -half ? cutAt(-half) : along1 > half ? cutAt(half) : null;
    const end = along2 < -half ? cutAt(-half) : along2 > half ? cutAt(half) : null;
    if (start) [x1, y1] = start;
    if (end) [x2, y2] = end;
  }
  const sign = swap ? -1 : 1;
  const name = ((swap ? 1 : 0) << 5) | (side << 3) | (facing << 1);
  for (const [px, py, end] of [
    [x1, y1, 0],
    [x2, y2, 1],
  ] as const) {
    const gap = (px - face.x) * nx + (py - face.y) * ny - depth;
    if (gap <= 0) out.push({ id: name | end, x: px - nx * gap * 0.5, y: py - ny * gap * 0.5, nx: nx * sign, ny: ny * sign, gap, pn: 0, pt: 0, massN: 0, massT: 0, bias: 0 });
  }
}

/** The bowl bends inward everywhere, so only corners can touch it. */
function touchingBowl(b: Box, bowl: Bowl, out: Touch[]) {
  const cos = Math.cos(b.angle);
  const sin = Math.sin(b.angle);
  const reach = b.hw + b.hh;
  const top = b.y + reach < bowl.rim;
  if (top && Math.abs(b.x - bowl.x) + reach < bowl.a) return;
  for (let i = 0; i < 4; i++) {
    const lx = i & 1 ? b.hw : -b.hw;
    const ly = i & 2 ? b.hh : -b.hh;
    const px = b.x + lx * cos - ly * sin;
    const py = b.y + lx * sin + ly * cos;
    const x = px - bowl.x;
    const y = py - bowl.rim;
    let nx: number;
    let ny: number;
    let gap: number;
    if (y <= 0) {
      gap = bowl.a - Math.abs(x);
      nx = x > 0 ? -1 : 1;
      ny = 0;
    } else {
      const f = Math.hypot(x / bowl.a, y / bowl.b);
      if (f < 0.6) continue;
      const gx = x / (bowl.a * bowl.a * f);
      const gy = y / (bowl.b * bowl.b * f);
      const slope = Math.hypot(gx, gy);
      gap = (1 - f) / slope;
      nx = -gx / slope;
      ny = -gy / slope;
    }
    if (gap <= 0) out.push({ id: i, x: px, y: py, nx, ny, gap: Math.max(gap, -14), pn: 0, pt: 0, massN: 0, massT: 0, bias: 0 });
  }
}

export class Boxes {
  readonly items: Box[] = [];
  private readonly pairs = new Map<number, Pair>();
  private rest = 0;
  private stillFor = 0;
  private turn = 0;
  isStill = true;
  /** Box that follows the hand, and where the hand is. */
  held: { item: Box; x: number; y: number } | null = null;

  constructor(readonly bowl: Bowl) {}

  add(item: Box) {
    this.items.push(item);
    this.wake();
  }

  remove(item: Box) {
    const at = this.items.indexOf(item);
    if (at === -1) return;
    this.items.splice(at, 1);
    for (const [name, pair] of this.pairs) if (pair.a === item || pair.b === item) this.pairs.delete(name);
    this.wake();
  }

  wake() {
    this.isStill = false;
    this.stillFor = 0;
  }

  /** A knock from below: everything hops a little. */
  knock(strength: number) {
    for (const item of this.items) {
      item.vy -= strength * (0.6 + 0.4 * Math.sin(item.key * 12.9898));
      item.spin += strength * 0.004 * Math.sin(item.key * 78.233);
    }
    this.wake();
  }

  advance(seconds: number) {
    if (this.isStill) return;
    this.rest += Math.min(seconds, 0.05);
    while (this.rest >= STEP) {
      this.rest -= STEP;
      this.step();
    }
    const isCalm = !this.held && this.items.every((item) => item.vx * item.vx + item.vy * item.vy < STILL_SPEED * STILL_SPEED && Math.abs(item.spin) < STILL_SPIN);
    this.stillFor = isCalm ? this.stillFor + seconds : 0;
    if (this.stillFor < STILL_FOR) return;
    for (const item of this.items) item.vx = item.vy = item.spin = 0;
    this.isStill = true;
  }

  private step() {
    const { items, held } = this;
    for (const item of items) {
      item.vy += GRAVITY * STEP;
      item.vx *= 0.9985;
      item.spin *= 0.994;
    }
    if (held) {
      held.item.vx = (held.x - held.item.x) * 18;
      held.item.vy = (held.y - held.item.y) * 18;
      held.item.spin *= 0.9;
    }
    this.findTouches();
    for (const pair of this.pairs.values()) this.prepare(pair);
    for (let round = 0; round < ROUNDS; round++) for (const pair of this.pairs.values()) this.solve(pair);
    for (const item of items) {
      item.x += item.vx * STEP;
      item.y += item.vy * STEP;
      item.angle += item.spin * STEP;
    }
  }

  private findTouches() {
    const { items } = this;
    const turn = ++this.turn;
    for (let i = 0; i < items.length; i++) {
      const b = items[i];
      this.update(b.key * 8192, null, b, turn);
      const reach = Math.hypot(b.hw, b.hh);
      for (let j = i + 1; j < items.length; j++) {
        const c = items[j];
        const far = reach + Math.hypot(c.hw, c.hh);
        if (Math.abs(b.x - c.x) < far && Math.abs(b.y - c.y) < far) this.update(b.key * 8192 + c.key + 1, b, c, turn);
      }
    }
    for (const [name, pair] of this.pairs) if (pair.seen !== turn) this.pairs.delete(name);
  }

  private update(name: number, a: Box | null, b: Box, turn: number) {
    const touches: Touch[] = [];
    if (a) touching(a, b, touches);
    else touchingBowl(b, this.bowl, touches);
    if (!touches.length) return;
    const before = this.pairs.get(name);
    if (before) {
      for (const touch of touches) {
        const same = before.touches.find((item) => item.id === touch.id);
        if (same) {
          touch.pn = same.pn;
          touch.pt = same.pt;
        }
      }
      before.touches = touches;
      before.seen = turn;
    } else {
      this.pairs.set(name, { a, b, touches, seen: turn });
    }
  }

  private prepare({ a, b, touches }: Pair) {
    for (const touch of touches) {
      const { nx, ny } = touch;
      const rbx = touch.x - b.x;
      const rby = touch.y - b.y;
      const rax = a ? touch.x - a.x : 0;
      const ray = a ? touch.y - a.y : 0;
      const [ima, iia] = a ? [a.im, a.ii] : [0, 0];
      const nb = rbx * ny - rby * nx;
      const na = rax * ny - ray * nx;
      touch.massN = 1 / (ima + b.im + iia * na * na + b.ii * nb * nb);
      const tb = rbx * nx + rby * ny;
      const ta = rax * nx + ray * ny;
      touch.massT = 1 / (ima + b.im + iia * ta * ta + b.ii * tb * tb);
      touch.bias = (PUSH_OUT / STEP) * Math.min(6, Math.max(0, -touch.gap - SLOP));
      if (!touch.pn) {
        // First touch: a little of the speed comes back, so tiles clatter instead of landing like dough.
        const speed = (b.vx - b.spin * rby - (a ? a.vx - a.spin * ray : 0)) * nx + (b.vy + b.spin * rbx - (a ? a.vy + a.spin * rax : 0)) * ny;
        if (speed < -90) touch.bias = Math.max(touch.bias, -speed * BOUNCE);
      }
      this.push(a, b, touch.pn * nx - touch.pt * ny, touch.pn * ny + touch.pt * nx, rax, ray, rbx, rby);
    }
  }

  private solve({ a, b, touches }: Pair) {
    for (const touch of touches) {
      const { nx, ny } = touch;
      const rbx = touch.x - b.x;
      const rby = touch.y - b.y;
      const rax = a ? touch.x - a.x : 0;
      const ray = a ? touch.y - a.y : 0;
      let dvx = b.vx - b.spin * rby - (a ? a.vx - a.spin * ray : 0);
      let dvy = b.vy + b.spin * rbx - (a ? a.vy + a.spin * rax : 0);
      const wanted = Math.max(0, touch.pn + touch.massN * (touch.bias - dvx * nx - dvy * ny));
      const dn = wanted - touch.pn;
      touch.pn = wanted;
      this.push(a, b, dn * nx, dn * ny, rax, ray, rbx, rby);

      dvx = b.vx - b.spin * rby - (a ? a.vx - a.spin * ray : 0);
      dvy = b.vy + b.spin * rbx - (a ? a.vy + a.spin * rax : 0);
      const most = FRICTION * touch.pn;
      const slide = Math.max(-most, Math.min(most, touch.pt + touch.massT * (dvx * ny - dvy * nx)));
      const dt = slide - touch.pt;
      touch.pt = slide;
      this.push(a, b, -dt * ny, dt * nx, rax, ray, rbx, rby);
    }
  }

  private push(a: Box | null, b: Box, px: number, py: number, rax: number, ray: number, rbx: number, rby: number) {
    b.vx += px * b.im;
    b.vy += py * b.im;
    b.spin += (rbx * py - rby * px) * b.ii;
    if (!a) return;
    a.vx -= px * a.im;
    a.vy -= py * a.im;
    a.spin -= (rax * py - ray * px) * a.ii;
  }
}

/** Is a point inside a box? */
export function holds(item: Box, x: number, y: number, extra = 0): boolean {
  const cos = Math.cos(item.angle);
  const sin = Math.sin(item.angle);
  const dx = x - item.x;
  const dy = y - item.y;
  return Math.abs(dx * cos + dy * sin) <= item.hw + extra && Math.abs(dy * cos - dx * sin) <= item.hh + extra;
}
