import { describe, expect, test } from "bun:test";
import { PetLife } from "../life/life";
import type { PetRoom } from "../life/room";
import { Drawing } from "./drawing";
import { Hand } from "./hand";
import type { Shelf } from "./keptThings";
import { KINDS, type Thing, levelsOf } from "./things";

const room: PetRoom = { width: 1200, height: 800, surfaces: [{ id: "ground", from: 0, to: 1200, top: 800 }] };

function shelfWith(kept: Record<string, string> = {}): Shelf {
  const all = new Map(Object.entries(kept));
  return { getItem: (key) => all.get(key) ?? null, setItem: (key, value) => void all.set(key, value) };
}
function drag(hand: Hand, from: readonly [number, number], to: readonly [number, number]): void {
  hand.down(from);
  hand.move(to, room);
  hand.up(to, room);
}
const only = (hand: Hand): Thing => { expect(hand.all).toHaveLength(1); return hand.all[0]!; };

describe("drawing", () => {
  test("every kind has room to stand on each of its levels, and is there again the next time", () => {
    for (const kind of KINDS) {
      const shelf = shelfWith();
      const hand = new Hand(shelf, () => {});
      hand.kind = kind;
      drag(hand, [200, 600], [700, 300]);
      for (const { from, to } of levelsOf(only(hand))) expect(to - from).toBeGreaterThanOrEqual(130);
      expect(new Hand(shelf, () => {}).all).toEqual(hand.all);
    }
  });

  test("stairs go up the way they were drawn", () => {
    const tops = (from: readonly [number, number], to: readonly [number, number]): number[] => {
      const hand = new Hand(shelfWith(), () => {});
      hand.kind = "stairs";
      drag(hand, from, to);
      return levelsOf(only(hand)).toSorted((a, b) => a.from - b.from).map(({ top }) => top);
    };
    const [right, left] = [tops([200, 600], [700, 400]), tops([700, 600], [200, 400])];
    expect(right).toEqual(right.toSorted((a, b) => b - a));
    expect(left).toEqual(left.toSorted((a, b) => a - b));
  });

  test("a click puts one there, moves nothing, and lets go beside it", () => {
    const hand = new Hand(shelfWith(), () => {});
    const click = (at: readonly [number, number]): void => { hand.down(at); hand.up(at, room); };
    click([500, 400]);
    const floor = only(hand);
    click([500, 400]);
    expect(only(hand)).toEqual(floor);
    expect(hand.picked).toEqual(floor);
    click([900, 200]);
    expect(only(hand)).toEqual(floor);
    expect(hand.picked).toBeNull();
  });

  test("it is moved, pulled longer, made of something else, and all of it taken back", () => {
    const hand = new Hand(shelfWith(), () => {});
    drag(hand, [200, 400], [500, 400]);
    drag(hand, [350, 400], [450, 300]);
    expect(only(hand)).toMatchObject({ x: 300, y: 300, wide: 300 });
    drag(hand, [600, 300], [800, 300]);
    expect(only(hand)).toMatchObject({ x: 300, wide: 500 });
    hand.wear("grass");
    expect(only(hand).look).toBe("grass");
    for (let i = 0; i < 3; i++) hand.goBack();
    expect(only(hand)).toMatchObject({ x: 200, y: 400, wide: 300, look: "wood" });
    hand.goBack();
    expect(hand.all).toHaveLength(0);
    expect(hand.canGoBack).toBe(false);
  });

  test("nothing gets off the page", () => {
    const hand = new Hand(shelfWith(), () => {});
    hand.kind = "tower";
    drag(hand, [1100, 700], [1190, 790]);
    const { x, y, wide, high } = only(hand);
    expect(x + wide).toBeLessThanOrEqual(1200);
    expect(y + high).toBeLessThanOrEqual(800);
  });

  test("floors and boxes from before are still there, and what is spoilt is not", () => {
    const before = [{ id: "own:1", from: 100, to: 400, top: 500 }, { id: "own:2", from: 500, to: 800, top: 600, walls: 90 }, { from: "x" }];
    const { all } = new Hand(shelfWith({ "pet-engine.surfaces": JSON.stringify(before) }), () => {});
    expect(all).toMatchObject([{ kind: "floor", x: 100, y: 500, wide: 300 }, { kind: "box", y: 510, high: 90 }]);
    expect(new Hand(shelfWith({ "pet-engine.drawn": "[{" }), () => {}).all).toHaveLength(0);
  });

  test("the bar takes clicks for itself", () => {
    const drawing = new Drawing({ shelf: shelfWith(), changed: () => {}, toggled: () => {} });
    drawing.toggle();
    const [bar] = drawing.bar(1200);
    const at = [bar!.x + bar!.wide - 30, bar!.y + 30] as const;
    drawing.down(at, 1200);
    drawing.up(at, room);
    expect(drawing.isDrawing).toBe(false);
    expect(drawing.things).toHaveLength(0);
  });

  test("a pet that is dropped on the stairs stands on them", () => {
    const drawing = new Drawing({ shelf: shelfWith({ "pet-engine.drawn": JSON.stringify([{ id: 1, kind: "stairs", look: "stone", x: 100, y: 500, wide: 900, high: 200 }]) }), changed: () => {}, toggled: () => {} });
    const life = new PetLife(drawing.with(room), { kinds: ["tuxedo"], size: "medium", follows: false, inCage: false }, 5);
    const { surfaces } = life.world;
    expect(surfaces.length).toBeGreaterThan(3);
    const [pet] = life.pets;
    const heights = new Set<number>();
    for (let i = 0; i < 60 * 240; i++) {
      life.advance(1 / 60);
      heights.add(Math.round(pet!.floor));
    }
    // In four minutes it has been up there by itself.
    expect(heights.size).toBeGreaterThan(1);
  }, 60000);
});
