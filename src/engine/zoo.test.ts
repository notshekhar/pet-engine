import { describe, expect, test } from "bun:test";

import type { PetKind } from "./animals";
import { noseEnd } from "./headFrame";
import { newPet } from "./newPet";
import type { Pet, Plan } from "./pet";
import { HEAD, STEP } from "./skeleton";
import { stepPet } from "./step";
import type { World } from "./surfaces";

const WORLD: World = { left: 0, right: 890, top: 560, depth: 0, surfaces: [{ id: "screen", from: 0, to: 890, y: 0 }] };

/** One of them after so many seconds of doing it. `each` sees every step. */
function doing(kind: PetKind, plan: Plan, seconds: number, each: (pet: Pet) => void = () => {}): Pet {
  const pet = newPet({ kind, x: 400, floor: 0, seed: 7, wool: { x: 700 } });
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

  test("a rat is small", () => {
    expect(headOf(doing("rat", { do: "rest", for: 9 }, 1.5))).toBeLessThan(headOf(doing("ginger", { do: "rest", for: 9 }, 1.5)) * 0.75);
  });
});
