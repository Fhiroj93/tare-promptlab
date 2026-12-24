import { describe, expect, it } from "vitest";
import { box, Boxes, type Bowl } from "@/lib/scale/boxes";
import { angleOf, fullScale, SWEEP, ticks } from "@/lib/scale/dial";
import { pack, weightOf } from "@/lib/scale/pack";
import { processorTime } from "./processor-time";

const bowl: Bowl = { x: 300, rim: 90, a: 276, b: 200 };

/** Lets a number of tiles of different width fall into the bowl. */
function pour(count: number, width: (i: number) => number, height: number) {
  const world = new Boxes(bowl);
  for (let i = 0; i < count; i++) {
    const item = box(i, 300 + 160 * Math.sin(i * 2.4), 40 - i * 26, width(i), height);
    item.angle = Math.sin(i * 7) * 0.8;
    world.add(item);
  }
  let seconds = 0;
  while (!world.isStill && seconds < 14) {
    world.advance(1 / 60);
    seconds += 1 / 60;
  }
  return { world, seconds };
}

describe("tiles in the bowl", () => {
  it("come to rest, stay inside and do not sink into each other", () => {
    const { world, seconds } = pour(60, (i) => 30 + ((i * 17) % 46), 34);
    expect(world.isStill).toBe(true);
    expect(seconds).toBeLessThan(9);
    for (const item of world.items) {
      const depth = Math.hypot((item.x - bowl.x) / bowl.a, Math.max(0, item.y - bowl.rim) / bowl.b);
      expect(depth).toBeLessThan(1);
    }
    let deepest = 0;
    world.items.forEach((a, i) =>
      world.items.slice(i + 1).forEach((b) => {
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        const least = Math.min(a.hw, a.hh) + Math.min(b.hw, b.hh);
        deepest = Math.max(deepest, least - distance);
      }),
    );
    expect(deepest).toBeLessThan(4);
  });
  it("uses no time once everything lies still, and wakes when a tile is taken out", () => {
    const { world } = pour(12, () => 50, 34);
    const before = world.items.map(({ x, y }) => [x, y]);
    world.advance(1);
    expect(world.items.map(({ x, y }) => [x, y])).toEqual(before);
    world.remove(world.items[0]);
    expect(world.isStill).toBe(false);
  });
  it("is quick enough for a phone", () => {
    const began = processorTime();
    const { seconds } = pour(99, (i) => 24 + ((i * 13) % 30), 25);
    // Far less computer time than the time it shows.
    expect((processorTime() - began) / 1000).toBeLessThan(seconds * 0.5);
  });
});

describe("packs", () => {
  it("always add up to the weight", () => {
    for (const tokens of [0, 1, 31, 99, 100, 101, 214, 999, 1000, 1234, 9999, 10_000, 98_765, 250_000, 1_048_576, 3_400_001]) {
      for (const most of [99, 48]) expect(weightOf(pack(tokens, most))).toBe(tokens);
    }
  });
  it("shows single tiles for small weights and packs for large ones", () => {
    expect(pack(31)).toEqual({ packs: [], open: 0, loose: 31 });
    expect(pack(214)).toEqual({ packs: [{ size: 100, count: 2 }], open: 0, loose: 14 });
    expect(pack(80, 48)).toEqual({ packs: [], open: 32, loose: 48 });
    expect(pack(123_456).loose).toBe(0);
  });
});

describe("the dial", () => {
  it("has room for the weight and does not waste half of its face", () => {
    for (const tokens of [0, 5, 31, 92, 93, 461, 900, 1001, 48_000, 999_999]) {
      const full = fullScale(tokens);
      expect(full).toBeGreaterThan(tokens);
      if (tokens > 10) expect(tokens / full).toBeGreaterThan(0.35);
    }
  });
  it("turns from one end to the other", () => {
    expect(angleOf(0, 50)).toBe(-SWEEP);
    expect(angleOf(50, 50)).toBe(SWEEP);
    expect(ticks(2000).filter((tick) => tick.label).map((tick) => tick.label)).toEqual(["0", "400", "800", "1.2k", "1.6k", "2k"]);
  });
});
