import { describe, expect, test } from "bun:test";

import type { PetKind } from "./animals";
import { fearOf } from "./heights";
import { newPet } from "./newPet";
import type { ActionName, Pet } from "./pet";
import { otherSurfaces } from "./places";
import { STEP } from "./skeleton";
import { stepPet } from "./step";
import type { Surface, World } from "./surfaces";

const SCREEN: Surface = { id: "screen", from: 0, to: 890, y: 0 };
const DOCK: Surface = { id: "dock", from: 263, to: 625, y: 32, isHome: true };
const HIGH: Surface = { id: "window:1", from: 300, to: 500, y: 260 };
const HALF_WAY: Surface = { id: "window:2", from: 60, to: 285, y: 150 };
const desk = (...surfaces: Surface[]): World => ({ left: 0, right: 890, top: 560, depth: 0, surfaces: [SCREEN, DOCK, ...surfaces] });

const petOn = ({ from, to, y }: Surface, kind: PetKind, seed = 1): Pet => newPet({ kind, x: (from + to) / 2, floor: y, seed, wool: { x: (from + to) / 2 + 40 } });

/** Everything it does, and every surface it stands on, until it has been told to go to `to` and is there or has given up. */
function goes(pet: Pet, to: Surface, world: World, pace: "run" | "walk" = "walk"): { did: ActionName[]; stoodOn: number[] } {
  pet.plan = [{ do: "travel", to: to.id, pace, t: 0 }, { do: "rest", for: 99, t: 0 }];
  const did: ActionName[] = [];
  const stoodOn: number[] = [];
  for (let t = 0; t < 40 && !["rest", "meow"].includes(pet.plan[0]!.do); t += STEP) {
    stepPet(pet, world);
    const doing = pet.plan[0]?.do;
    if (doing && doing !== did.at(-1)) did.push(doing);
    if (!pet.inAir && pet.floor !== stoodOn.at(-1)) stoodOn.push(pet.floor);
  }
  return { did, stoodOn };
}

describe("at the edge of something high", () => {
  test("the deeper it is the more afraid it is, and the shy ones most of all", () => {
    const [bold, shy] = [petOn(HIGH, "black"), petOn(HIGH, "persian")];
    expect(fearOf(shy, 32)).toBe(0);
    expect(fearOf(bold, 230)).toBeGreaterThan(fearOf(bold, 120));
    expect(fearOf(shy, 160)).toBeGreaterThan(fearOf(bold, 160));
  });

  test("off the Dock it just jumps", () => {
    const { did } = goes(petOn(DOCK, "persian"), SCREEN, desk());
    expect(did).toContain("jump");
    expect(did).not.toContain("dare");
  });

  test("it looks down with its ears back, and puts a paw over the edge, before it jumps", () => {
    const pet = petOn(HIGH, "ginger");
    // It has turned back often enough.
    pet.turnedBack = 2;
    let [ears, lowest] = [0, Infinity];
    pet.plan = [{ do: "travel", to: DOCK.id, t: 0 }];
    let dared = 0;
    for (let t = 0; t < 30 && !pet.inAir; t += STEP) {
      stepPet(pet, desk(HIGH));
      if (pet.plan[0]?.do !== "dare") continue;
      dared += STEP;
      ears = Math.max(ears, pet.ears.at);
      lowest = Math.min(lowest, ...pet.legs.map(({ at }) => at[1]));
    }
    expect(dared).toBeGreaterThan(2.5);
    expect(ears).toBeGreaterThan(0.4);
    expect(lowest).toBeLessThan(HIGH.y - 2);
    expect(pet.inAir).toBe(true);
  });

  test("some turn back, and none stays up there for ever", () => {
    let turned = 0;
    for (const kind of ["black", "ginger", "persian"] as const) for (const seed of [1, 2, 3, 4]) {
      const pet = petOn(HIGH, kind, seed);
      let tries = 0;
      while (pet.floor === HIGH.y && tries++ < 4) goes(pet, DOCK, desk(HIGH));
      expect(pet.floor).toBe(DOCK.y);
      expect(tries).toBeLessThan(4);
      expect(pet.turnedBack).toBe(0);
      turned += tries - 1;
    }
    expect(turned).toBeGreaterThan(2);
  });

  test("it goes by whatever is half way down", () => {
    const pet = petOn(HIGH, "tuxedo");
    pet.turnedBack = 2;
    expect(goes(pet, DOCK, desk(HIGH, HALF_WAY)).stoodOn).toEqual([HIGH.y, HALF_WAY.y, DOCK.y]);
  });

  test("in a hurry it does not think about it", () => {
    const { did, stoodOn } = goes(petOn(HIGH, "persian"), DOCK, desk(HIGH), "run");
    expect(did).not.toContain("dare");
    expect(stoodOn.at(-1)).toBe(DOCK.y);
  });

  // Its way down is a narrow gap between two windows: the flattest jump would end on the other window, or past the Dock.
  const NEXT_TO_IT: Surface = { id: "window:3", from: 60, to: 420, y: 190 };
  const RIGHT: Surface = { id: "window:4", from: 480, to: 850, y: 300 };

  test("it hops higher to come down steeper, where there is not much room beside it", () => {
    const { stoodOn } = goes(petOn(RIGHT, "black"), DOCK, desk(NEXT_TO_IT, RIGHT), "run");
    expect(stoodOn).toEqual([RIGHT.y, DOCK.y]);
  });

  test("nobody goes where there is no way back from", () => {
    // As wide as the screen: whoever is up there stays there.
    const FULL: Surface = { id: "window:5", from: 0, to: 890, y: 300 };
    const ids = (world: World): string[] => otherSurfaces(petOn(DOCK, "black"), world).map(({ id }) => id);
    expect(ids(desk(RIGHT))).toContain(RIGHT.id);
    expect(ids(desk(FULL))).not.toContain(FULL.id);
  });
});
