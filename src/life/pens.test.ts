import { describe, expect, test } from "bun:test";

import { HEAD } from "../engine/skeleton";
import { type LifeOptions, PetLife } from "./life";
import { type PetRoom, type PetSurface, spotAt } from "./room";

const OPTIONS: LifeOptions = { kinds: ["ginger", "corgi"], size: "medium", follows: false, inCage: false };
const SCREEN: PetSurface = { id: "screen", from: 0, to: 1512, top: 949 };
const DOCK: PetSurface = { id: "dock", from: 450, to: 1060, top: 894, isHome: true };
/** Up in the middle of nowhere. */
const BOX: PetSurface = { id: "own:1", from: 100, to: 400, top: 500, walls: 120 };
const room = (...surfaces: PetSurface[]): PetRoom => ({ width: 1512, height: 949, surfaces: [SCREEN, ...surfaces] });

const live = (life: PetLife, seconds: number, each = () => {}): void => {
  for (let t = 0; t < seconds; t += 1 / 60) {
    life.advance(1 / 60);
    each();
  }
};
const whereIs = (life: PetLife, i = 0): readonly [number, number] => life.onPage([life.pets[i]!.x, life.pets[i]!.floor, 0]);

/** The way a hand does it: takes one of them by the neck, and lets go of it over there. */
function carry(life: PetLife, i: number, x: number, y: number, speed = 0): void {
  const pet = life.pets[i]!;
  const [fromX, fromY] = life.onPage(pet.joints[HEAD]!);
  const at = (px: number, py: number) => spotAt(life.view, px, py);
  life.tell({ kind: "grab", what: "pet", ...at(fromX, fromY) }, pet);
  live(life, 0.3);
  life.tell({ kind: "move", ...at(x, y) }, pet);
  live(life, 0.8);
  if (speed) for (let t = 0; t < 0.12; t += 1 / 60) {
    life.tell({ kind: "move", ...at(x + speed * t, y) }, pet);
    life.advance(1 / 60);
  }
  life.tell({ kind: "drop" }, pet);
}

const isInBox = ([x, y]: readonly [number, number]): boolean => x > BOX.from && x < BOX.to && y > BOX.top - BOX.walls! && y < BOX.top + 1;

describe("a box that you have drawn", () => {
  test("whoever is put in it stays in it, whatever happens, until your hand takes it out", () => {
    const life = new PetLife(room(DOCK, BOX), OPTIONS, 5);
    carry(life, 0, 250, 440);
    live(life, 2);
    expect(isInBox(whereIs(life))).toBe(true);
    let hasLeft = false;
    live(life, 400, () => { hasLeft ||= !isInBox(whereIs(life)); });
    expect(hasLeft).toBe(false);
    carry(life, 0, 760, 700);
    live(life, 2);
    expect(whereIs(life)[1]).toBeGreaterThan(DOCK.top - 10);
  });

  // In the second and the third of these lives a tornado goes by.
  test.each([5, 3, 4])("nobody jumps in by itself, and no wind blows anybody in: %i", (seed) => {
    const life = new PetLife(room(DOCK, { ...BOX, from: 500, to: 800, top: 780 }), OPTIONS, seed);
    let hasCome = false;
    live(life, 300, () => { hasCome ||= life.pets.some((_, i) => Math.abs(whereIs(life, i)[1] - 777) < 2); });
    expect(hasCome).toBe(false);
  });

  test("thrown at its wall from inside, it hits the wall", () => {
    const life = new PetLife(room(DOCK, BOX), OPTIONS, 5);
    carry(life, 0, 150, 470, 1200);
    let farthest = 0;
    live(life, 2, () => { farthest = Math.max(farthest, ...life.pets[0]!.joints.map((joint) => life.onPage(joint)[0])); });
    expect(farthest).toBeLessThan(BOX.to + 4);
    expect(isInBox(whereIs(life))).toBe(true);
  });

  test("drawn round whoever sits on the Dock it catches them, and leaves the Dock on both sides", () => {
    const life = new PetLife(room(DOCK), { ...OPTIONS, kinds: ["ginger"] }, 5);
    live(life, 1);
    const [x] = whereIs(life);
    const box = { ...BOX, from: x - 90, to: x + 90, top: DOCK.top };
    life.enter(room(DOCK, box));
    live(life, 200);
    expect(Math.abs(whereIs(life)[0] - x)).toBeLessThan(90);
    expect(life.world.surfaces.map(({ id }) => id)).toEqual(["screen", "dock", "dock|1", "own:1"]);
  });
});
