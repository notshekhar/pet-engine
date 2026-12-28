import { describe, expect, test } from "bun:test";

import { ANIMALS, type PetKind, bodyOf } from "./animals";
import { newPet } from "./newPet";
import type { Pet } from "./pet";
import { HEAD, LEG, MIDDLE, NECK, STEP, TIP_A, TIP_B } from "./skeleton";
import { applyInput, stepPet } from "./step";
import type { World } from "./surfaces";
import { minus, size } from "./vectors";

const world: World = {
  left: 0, right: 890, top: 560, depth: 0,
  surfaces: [{ id: "screen", from: 0, to: 890, y: 0 }, { id: "dock", from: 263, to: 625, y: 32, isHome: true }, { id: "window:1", from: 120, to: 420, y: 180 }, { id: "window:2", from: 500, to: 800, y: 300 }],
};
/** Seeded, so that a throw that fails here fails again. */
const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** Carried somewhere and thrown some way. */
function thrown(kind: PetKind, seed: number): Pet {
  const next = random(seed);
  const pet = newPet({ kind, x: 440, floor: 32, seed, wool: { x: 480 } });
  let [x, y] = [60 + next() * 770, 60 + next() * 440];
  const [vx, vy] = [(next() - 0.5) * 1400, (next() - 0.5) * 1200];
  const carry = (seconds: number, each: () => void): void => {
    for (let i = 0; i < seconds / STEP; i++) {
      each();
      applyInput(pet, { kind: "move", x, y }, world);
      stepPet(pet, world);
    }
  };
  applyInput(pet, { kind: "grab", what: "pet", x: pet.x, y: 60 }, world);
  carry(0.6, () => {});
  carry(0.12, () => { [x, y] = [x + vx * STEP, y + vy * STEP]; });
  applyInput(pet, { kind: "drop" }, world);
  return pet;
}

/** The roughest things that were seen between the throw and a moment after it stands, for as large as it is. */
interface Seen {
  /** How fast its middle was suddenly thrown up from where it lay, in cm a second. */
  thrownUp: number;
  /** How deep a paw was in the floor, how far an ear got round its neck, and a paw round its back, in cm in one step. */
  sunk: number;
  earFlew: number;
  pawFlew: number;
}

function landingOf(kind: PetKind, seed: number): Seen {
  const pet = thrown(kind, seed);
  const seen: Seen = { thrownUp: 0, sunk: 0, earFlew: 0, pawFlew: 0 };
  const paws = LEG.map(({ first }) => first + 3);
  let [last, lastUp, lay, standsFor] = [pet.joints, 0, 0, 0];
  for (let i = 0; i < 5 / STEP && standsFor < 0.3; i++) {
    stepPet(pet, world);
    const flew = (joint: number, round: number): number => size(minus(minus(pet.joints[joint]!, pet.joints[round]!), minus(last[joint]!, last[round]!))) / pet.size;
    const up = (pet.joints[MIDDLE]![1] - last[MIDDLE]![1]) / STEP / pet.size;
    if (lay > 0.1) seen.thrownUp = Math.max(seen.thrownUp, up - lastUp);
    for (const paw of paws) {
      seen.sunk = Math.max(seen.sunk, (pet.floor + bodyOf(pet).paw - pet.joints[paw]![1]) / pet.size);
      seen.pawFlew = Math.max(seen.pawFlew, flew(paw, MIDDLE));
    }
    for (const ear of [TIP_A, TIP_B, HEAD]) seen.earFlew = Math.max(seen.earFlew, flew(ear, NECK));
    [last, lastUp, lay] = [pet.joints.map((joint) => [...joint] as typeof joint), up, pet.loose?.touched ?? 0];
    standsFor = pet.loose ? 0 : standsFor + STEP;
  }
  return seen;
}

describe("coming down from a throw", () => {
  test.each(ANIMALS.map(({ id }) => id))("%s: lands in one go, with its head on its neck and its paws on the floor", (kind) => {
    for (let seed = 1; seed <= 16; seed++) {
      const { thrownUp, sunk, earFlew, pawFlew } = landingOf(kind, seed * 7919);
      expect({ seed, isThrownUp: thrownUp > 60, isSunk: sunk > 3, isEarLoose: earFlew > 7, isPawLoose: pawFlew > 9 }).toEqual({ seed, isThrownUp: false, isSunk: false, isEarLoose: false, isPawLoose: false });
    }
  });
});
