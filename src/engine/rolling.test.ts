import { describe, expect, test } from "bun:test";

import type { PetKind } from "./animals";
import { newPet } from "./newPet";
import type { Pet, Wool } from "./pet";
import { STEP } from "./skeleton";
import { stepPet } from "./step";
import type { World } from "./surfaces";
import { DOCK, desk, dockFor, run as live, throwIt } from "./testing/desk";
import { woolSize } from "./thread";

const FLOOR = { id: "screen", from: 0, to: 4000, y: 0 };
const SHELF = { id: "window:1", from: 200, to: 500, y: 200 };
const room: World = { left: 0, right: 4000, top: 900, depth: 0, surfaces: [FLOOR, SHELF] };

/** Somebody who only looks on, and its toy, which begins like this. */
function toyWith(kind: PetKind, state: Partial<Wool>): Pet {
  const pet = newPet({ kind, x: 60, floor: 0, seed: 3, wool: { x: 1000 } });
  pet.plan = [{ do: "rest", for: 999, t: 0 }];
  Object.assign(pet.wool, state, { still: 0 });
  return pet;
}
function run(pet: Pet, seconds: number, each: (wool: Wool, t: number) => void = () => {}): Wool {
  for (let i = 0; i < seconds / STEP; i++) {
    stepPet(pet, room);
    each(pet.wool, i * STEP);
  }
  return pet.wool;
}
const TOYS = [["ball", "shiba"], ["wool", "black"]] as const;

describe("a toy by itself", () => {
  test.each(TOYS)("%s: every bounce is lower than the one before, and then it lies still", (_, kind) => {
    const pet = toyWith(kind, { y: 100 });
    const tops: number[] = [];
    let [last, wasRising] = [Infinity, false];
    run(pet, 8, (wool) => {
      const height = wool.y - woolSize(wool);
      if (wasRising && height < last) tops.push(last);
      [wasRising, last] = [height > last, height];
    });
    expect(tops.length).toBeGreaterThan(2);
    expect(tops).toEqual([...tops].sort((a, b) => b - a));
    expect(last).toBeCloseTo(0, 1);
    expect(pet.wool.still).toBeGreaterThan(0.4);
  });

  test.each(TOYS)("%s: thrown without a spin it slips, and then its skin goes as fast as it rolls", (_, kind) => {
    const pet = toyWith(kind, { vx: 300, spin: [0, 0] });
    const soon = { ...run(pet, 0.05) };
    expect(soon.spin[0]).toBeGreaterThan(10);
    expect(soon.vx).toBeGreaterThan(soon.spin[0] + 40);
    const later = run(pet, 1.2);
    expect(later.vx).toBeGreaterThan(20);
    expect(Math.abs(later.vx - later.spin[0])).toBeLessThan(3);
  });

  test("with a spin backwards it comes back", () => {
    const pet = toyWith("shiba", { vx: 60, spin: [-500, 0] });
    expect(run(pet, 1.5).vx).toBeLessThan(-20);
  });

  test("a spin turns into speed as it bounces", () => {
    const pet = toyWith("shiba", { y: 90, spin: [400, 0] });
    expect(run(pet, 1).vx).toBeGreaterThan(40);
  });

  test.each(TOYS)("%s: tips over the edge of a shelf round its corner, and never jumps", (_, kind) => {
    const pet = toyWith(kind, { x: 460, vx: 70, spin: [70, 0] });
    pet.wool.y = SHELF.y + woolSize(pet.wool);
    let [last, highest, nearest] = [pet.wool.y, 0, Infinity];
    const wool = run(pet, 4, ({ x, y }) => {
      highest = Math.max(highest, y - last);
      last = y;
      if (x > SHELF.to && y > SHELF.y) nearest = Math.min(nearest, Math.hypot(x - SHELF.to, y - SHELF.y));
    });
    // Up again from the floor below is a bounce, and no faster than it fell.
    expect(highest).toBeLessThan(3);
    expect(nearest).toBeGreaterThan(woolSize(wool) - 0.5);
    expect(wool.x).toBeGreaterThan(SHELF.to);
    expect(wool.y).toBeLessThan(SHELF.y - 100);
  });

  test("the corner of a shelf throws it to the side, and sets it spinning", () => {
    const pet = toyWith("shiba", { x: SHELF.to + 2, y: 260 });
    const wool = run(pet, 0.7);
    expect(wool.vx).toBeGreaterThan(40);
    expect(wool.spin[0]).toBeGreaterThan(40);
  });

  test("up through a shelf from below it is not in the way, and it lands on it", () => {
    const pet = toyWith("shiba", { x: 350, y: 150, vy: 420 });
    let last = 150;
    let farthest = 0;
    const wool = run(pet, 4, ({ y }) => { farthest = Math.max(farthest, Math.abs(y - last)); last = y; });
    expect(farthest).toBeLessThan(2.5);
    expect(wool.y).toBeCloseTo(SHELF.y + woolSize(wool), 1);
  });
});

describe("a toy that is in the way", () => {
  test("bounces off the paws of whoever stands there, and does not roll through it", () => {
    const company = dockFor(["corgi", "cow"], 3, 160);
    const [corgi, cow] = company.pets as [Pet, Pet];
    for (const pet of company.pets) pet.plan = [{ do: "rest", for: 99, t: 0 }];
    Object.assign(corgi.wool, { x: cow.x - 60, vx: 220, still: 0 });
    let farthest = -Infinity;
    live(company, desk, 1.5, () => { farthest = Math.max(farthest, corgi.wool.x); });
    expect(farthest).toBeLessThan(cow.x);
    expect(corgi.wool.x).toBeLessThan(farthest - 3);
  });

  test("is kicked along by whoever runs into it, and left where it is by whoever walks by", () => {
    const passed = (pace: "walk" | "run"): number => {
      const company = dockFor(["corgi", "horse"], 3, 0);
      const [corgi, horse] = company.pets as [Pet, Pet];
      corgi.plan = [{ do: "rest", for: 99, t: 0 }];
      horse.plan = [{ do: "go", x: 560, pace, t: 0 }];
      Object.assign(corgi.wool, { x: 440, still: 0 });
      live(company, desk, 1.4);
      return corgi.wool.x - 440;
    };
    expect(passed("run")).toBeGreaterThan(15);
    expect(Math.abs(passed("walk"))).toBeLessThan(1);
  });

  test("two of them knock each other away", () => {
    const company = dockFor(["corgi", "black"], 3, 260);
    const [corgi, black] = company.pets as [Pet, Pet];
    for (const pet of company.pets) pet.plan = [{ do: "rest", for: 99, t: 0 }];
    Object.assign(corgi.wool, { x: 400, vx: 200, spin: [200, 0], still: 0 });
    Object.assign(black.wool, { x: 450, vx: 0 });
    live(company, desk, 1);
    expect(black.wool.x).toBeGreaterThan(452);
    expect(corgi.wool.x).toBeLessThan(black.wool.x - woolSize(corgi.wool) - woolSize(black.wool) + 0.5);
  });

  test("goes where you throw it, and comes to rest on what is there", () => {
    const company = dockFor(["corgi"]);
    const [pet] = company.pets as [Pet];
    throwIt(company, pet, "wool", 200, 200);
    pet.plan = [{ do: "rest", for: 99, t: 0 }];
    live(company, desk, 6);
    expect([0, DOCK.y]).toContain(Math.round(pet.wool.y - woolSize(pet.wool) * pet.size));
  });
});
