import { describe, expect, test } from "bun:test";

import { type PetKind, bodyOf } from "./animals";
import { noseEnd } from "./headFrame";
import { newPet } from "./newPet";
import type { Pet, Plan } from "./pet";
import { HEAD, LEG, MIDDLE, STEP, TAIL, TAIL_BONES } from "./skeleton";
import { applyInput, stepPet } from "./step";
import type { World } from "./surfaces";
import { minus, size } from "./vectors";

const WORLD: World = { left: 0, right: 890, top: 560, depth: 0, surfaces: [{ id: "screen", from: 0, to: 890, y: 0 }] };

const petOf = (kind: PetKind): Pet => newPet({ kind, x: 400, floor: 0, seed: 7, wool: { x: 700 } });

/** One of them after so many seconds of doing it. `each` sees every step. */
function doing(kind: PetKind, plan: Plan, seconds: number, each: (pet: Pet) => void = () => {}): Pet {
  const pet = petOf(kind);
  pet.plan = [{ ...plan, t: 0 }];
  for (let i = 0; i < seconds / STEP; i++) {
    stepPet(pet, WORLD);
    each(pet);
  }
  return pet;
}
const headOf = (pet: Pet): number => pet.joints[HEAD]![1];

describe("animals of other shapes", () => {
  test("a giraffe sees over everybody else, and still gets down to the grass", () => {
    const tall = headOf(doing("giraffe", { do: "rest", for: 9 }, 1.5));
    for (const kind of ["lion", "horse", "zebra", "elephant"] as const) expect(headOf(doing(kind, { do: "rest", for: 9 }, 1.5))).toBeLessThan(tall - 4);
    const down = noseEnd(doing("giraffe", { do: "graze", for: 9 }, 2)).at[1];
    expect(down).toBeLessThan(9);
    expect(down).toBeGreaterThan(0);
  });

  test("an elephant's trunk hangs down, goes up when it toots, and never through the floor", () => {
    const hangs = doing("elephant", { do: "rest", for: 9 }, 1.5);
    expect(noseEnd(hangs).at[1]).toBeLessThan(headOf(hangs) - 5);
    let highest = -Infinity;
    doing("elephant", { do: "trumpet" }, 2, (pet) => { highest = Math.max(highest, noseEnd(pet).at[1] - headOf(pet)); });
    expect(highest).toBeGreaterThan(3);
    doing("elephant", { do: "rest", pose: "sleep", eyes: 0, for: 9 }, 3, (pet) => {
      const { at, thick } = noseEnd(pet);
      expect(at[1]).toBeGreaterThanOrEqual(thick);
    });
  });

  test("a tortoise goes into its shell when it is thrown, head and legs, and has its feet out again to land", () => {
    const pet = petOf("tortoise");
    const farthest = (): number => Math.max(...[HEAD, ...LEG.map(({ first }) => first + 3)].map((joint) => size(minus(pet.joints[joint]!, pet.joints[MIDDLE]!)))) / pet.size;
    const stands = farthest();
    applyInput(pet, { kind: "grab", what: "pet", x: pet.x, y: 12 }, WORLD);
    for (let i = 0; i < 0.6 / STEP; i++) { applyInput(pet, { kind: "move", x: pet.x, y: 260 }, WORLD); stepPet(pet, WORLD); }
    expect(farthest()).toBeLessThan(stands * 0.8);
    applyInput(pet, { kind: "drop" }, WORLD);
    let [landed, sunk] = [false, 0];
    for (let i = 0; i < 3 / STEP; i++) {
      stepPet(pet, WORLD);
      landed ||= !pet.loose;
      sunk = Math.max(sunk, ...LEG.map(({ first }) => pet.floor - pet.joints[first + 3]![1]));
    }
    expect({ landed, isSunk: sunk > 1 }).toEqual({ landed: true, isSunk: false });
    expect(farthest()).toBeGreaterThan(stands * 0.9);
  });

  test("a gecko's feet are out beside it, and its belly is just over the floor", () => {
    const apart = (kind: PetKind): number => {
      const pet = petOf(kind);
      return size(minus(pet.joints[LEG[0]!.first + 3]!, pet.joints[LEG[1]!.first + 3]!)) / pet.size;
    };
    expect(apart("gecko")).toBeGreaterThan(apart("black") * 1.8);
    expect(bodyOf(petOf("gecko")).poses.stand.hip).toBeLessThan(bodyOf(petOf("black")).poses.stand.hip * 0.5);
  });

  test("a strider's tail feels the ground when it stands, but for a fly now and then", () => {
    let [looks, feels] = [0, 0];
    doing("strider", { do: "rest", for: 99 }, 20, (pet) => {
      looks++;
      if (pet.joints[TAIL + TAIL_BONES - 1]![1] - pet.floor < pet.size) feels++;
    });
    expect(feels / looks).toBeGreaterThan(0.7);
  });

  test("a rat is small", () => {
    expect(headOf(doing("rat", { do: "rest", for: 9 }, 1.5))).toBeLessThan(headOf(doing("ginger", { do: "rest", for: 9 }, 1.5)) * 0.75);
  });
});
