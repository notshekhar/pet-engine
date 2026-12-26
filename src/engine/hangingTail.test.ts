import { describe, expect, test } from "bun:test";

import { type PetKind, bodyOf } from "./animals";
import { forwardOf } from "./frame";
import { newPet } from "./newPet";
import type { Pet, Plan } from "./pet";
import { LEGS, STEP, TAIL } from "./skeleton";
import { stepPet } from "./step";
import type { World } from "./surfaces";
import { dot, minus, size } from "./vectors";

const HANGING: readonly PetKind[] = ["giraffe", "horse", "zebra", "cow", "elephant"];
const FLOOR: World = { left: 0, right: 3000, top: 900, depth: 0, surfaces: [{ id: "screen", from: 0, to: 3000, y: 0, isHome: true }] };
const TIP = LEGS - 1;

/** One that does nothing but `plan`, with no fly near it unless the test sends one. */
function petWith(kind: PetKind, plan: Plan): Pet {
  const pet = newPet({ kind, x: 1500, floor: 0, seed: 3, wool: { x: 200 } });
  pet.plan = [{ ...plan, t: 0 }];
  noFlies(pet);
  return pet;
}

const noFlies = (pet: Pet): void => void (pet.hangingTail!.fly = { at: Infinity, way: 1, more: 0 });

function run(pet: Pet, seconds: number, each: () => void = () => {}): void {
  for (let i = 0; i < seconds / STEP; i++) {
    stepPet(pet, FLOOR);
    each();
  }
}

const longOf = (pet: Pet): number => bodyOf(pet).tail.bone * (TIP - TAIL) * pet.size;

/** Where its tip is, seen from its root: how far behind it, and how far up, in lengths of the tail. */
function tipOf(pet: Pet): { back: number; up: number } {
  const way = minus(pet.joints[TIP]!, pet.joints[TAIL]!);
  const long = longOf(pet);
  return { back: -dot(way, forwardOf(pet)) / long, up: way[1] / long };
}

/** The farthest that its tip gets from where it was in the beginning, seen from its root, in lengths of the tail. */
function rangeOf(pet: Pet, seconds: number): number {
  const begin = minus(pet.joints[TIP]!, pet.joints[TAIL]!);
  let farthest = 0;
  run(pet, seconds, () => {
    farthest = Math.max(farthest, size(minus(minus(pet.joints[TIP]!, pet.joints[TAIL]!), begin)));
  });
  return farthest / longOf(pet);
}

describe("a tail that hangs", () => {
  test.each(HANGING)("%s: hangs clear of the legs, and is still when nothing moves it", (kind) => {
    const pet = petWith(kind, { do: "rest", pose: "stand", for: 99 });
    run(pet, 4);
    const { back, up } = tipOf(pet);
    expect(up).toBeLessThan(-0.5);
    expect(back).toBeGreaterThan(0.25);
    expect(rangeOf(pet, 1)).toBeLessThan(0.03);
  });

  test.each(HANGING)("%s: sways when it walks, and comes to rest after", (kind) => {
    const pet = petWith(kind, { do: "go", x: 2800, pace: "walk" });
    run(pet, 2);
    expect(rangeOf(pet, 2)).toBeGreaterThan(0.08);
    pet.plan = [{ do: "rest", pose: "stand", for: 99, t: 0 }];
    run(pet, 5);
    expect(rangeOf(pet, 1)).toBeLessThan(0.03);
  });

  test("a giraffe carries it over its back at a gallop", () => {
    const pet = petWith("giraffe", { do: "go", x: 2900, pace: "run" });
    let highest = -1;
    run(pet, 4, () => {
      highest = Math.max(highest, tipOf(pet).up);
    });
    expect(highest).toBeGreaterThan(0.4);
  });

  test("swats a fly, but not one that comes while it sleeps", () => {
    const swatOf = (eyes: "open" | "closed"): number => {
      const pet = petWith("cow", eyes === "open" ? { do: "rest", pose: "stand", for: 99 } : { do: "rest", pose: "sleep", eyes: 0, for: 99 });
      run(pet, 6);
      pet.hangingTail!.fly = { at: -Infinity, way: 1, more: 1 };
      return rangeOf(pet, 1.5);
    };
    expect(swatOf("open")).toBeGreaterThan(0.3);
    expect(swatOf("closed")).toBeLessThan(0.05);
  });

  test("lies on the floor when its owner lies down, and never goes into it", () => {
    const pet = petWith("lion", { do: "rest", pose: "loaf", for: 99 });
    run(pet, 4);
    let lowest = Infinity;
    run(pet, 1, () => {
      lowest = Math.min(lowest, ...pet.joints.slice(TAIL, LEGS).map(([, y]) => y));
    });
    expect(lowest).toBeGreaterThan(0);
    expect(tipOf(pet).back).toBeGreaterThan(0.5);
  });
});
