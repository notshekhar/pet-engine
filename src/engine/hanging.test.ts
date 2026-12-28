import { describe, expect, test } from "bun:test";

import { ANIMALS, type PetKind, bodyOf } from "./animals";
import { newPet } from "./newPet";
import type { Pet } from "./pet";
import { CHEST, HIP, LEG, NECK, STEP } from "./skeleton";
import { applyInput, stepPet } from "./step";
import type { World } from "./surfaces";
import { minus, size } from "./vectors";

const world: World = { left: 0, right: 3000, top: 900, depth: 0, surfaces: [{ id: "screen", from: 0, to: 3000, y: 0 }] };

/** A pet in a hand that can be moved, at some cm a second, for some seconds. */
function lifted(kind: PetKind): { pet: Pet; carry: (seconds: number, speed: number, each?: () => void) => void } {
  const pet = newPet({ kind, x: 1000, floor: 0, seed: 3, yaw: 0.5, wool: { x: 2500 } });
  let x = 1000;
  applyInput(pet, { kind: "grab", what: "pet", x, y: 300 }, world);
  const carry = (seconds: number, speed: number, each = (): void => {}): void => {
    for (let i = 0; i < seconds / STEP; i++) {
      applyInput(pet, { kind: "move", x: (x += speed * STEP), y: 300 }, world);
      stepPet(pet, world);
      each();
    }
  };
  return { pet, carry };
}

/** How far its chest is over its hips, as a part of its back, and its paws behind the hand, in its own cm. */
const sagOf = ({ joints }: Pet): number => (joints[CHEST]![1] - joints[HIP]![1]) / size(minus(joints[CHEST]!, joints[HIP]!));
const pawsBehind = ({ joints, size: large }: Pet): number => (joints[NECK]![0] - LEG.reduce((sum, { first }) => sum + joints[first + 3]![0], 0) / LEG.length) / large;

const KINDS = ANIMALS.map(({ id }) => id);

describe("held by the neck", () => {
  test.each(KINDS)("%s: its weight pulls its hips down, clearly lower than its chest", (kind) => {
    const { pet, carry } = lifted(kind);
    carry(3, 0);
    expect(sagOf(pet)).toBeGreaterThan(0.5);
  });

  test.each(KINDS)("%s: its paws come after the hand late, swing, and come to rest again", (kind) => {
    const { pet, carry } = lifted(kind);
    carry(3, 0);
    const rest = pawsBehind(pet);
    let late = 0;
    carry(0.3, 400, () => { late = Math.max(late, pawsBehind(pet) - rest); });
    expect(late).toBeGreaterThan(7);
    carry(2.5, 0);
    expect(Math.abs(pawsBehind(pet) - rest)).toBeLessThan(2.5);
  });

  test.each(KINDS)("%s: shaken as hard as you like, no leg gets longer", (kind) => {
    const { pet, carry } = lifted(kind);
    let longer = 0;
    const measure = (): void => { for (const [from, to, length] of bodyOf(pet).chains) longer = Math.max(longer, Math.abs(size(minus(pet.joints[from]!, pet.joints[to]!)) - length)); };
    for (const speed of [900, -1400, 1400, -900]) carry(0.15, speed, measure);
    expect(longer).toBeLessThan(0.01);
  });

  test("what is heavy swings slower than what is small", () => {
    const backAfter = (kind: PetKind): number => {
      const { pet, carry } = lifted(kind);
      carry(3, 0);
      const rest = pawsBehind(pet);
      carry(0.12, 400);
      let [time, back] = [0, Infinity];
      carry(2, 0, () => { time += STEP; if (pawsBehind(pet) < rest) back = Math.min(back, time); });
      return back;
    };
    expect(backAfter("elephant")).toBeGreaterThan(backAfter("rat"));
  });
});
