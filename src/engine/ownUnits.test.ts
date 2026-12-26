import { describe, expect, test } from "bun:test";
import { ANIMALS, type PetKind, bodyOf, sizeOf } from "./animals";
import { newPet } from "./newPet";
import { inOwnUnits } from "./ownUnits";
import type { Pet } from "./pet";
import { HEAD, STEP } from "./skeleton";
import { applyInput, stepPet } from "./step";
import type { World } from "./surfaces";

const WORLD: World = { left: 0, right: 890, top: 560, depth: 0, surfaces: [{ id: "screen", from: 0, to: 890, y: 0, isHome: true }] };
const petOf = (kind: PetKind): Pet => newPet({ kind, x: 400, floor: 0, seed: 5, wool: { x: 480 } });

function run(pet: Pet, seconds: number): void {
  for (let i = 0; i < seconds / STEP; i++) stepPet(pet, WORLD);
}

/** How high its head is over the floor when it just stands there, in cm of the room. */
function heightOf(kind: PetKind): number {
  const pet = petOf(kind);
  pet.plan = [{ do: "rest", for: 99, t: 0 }];
  run(pet, 2);
  return pet.joints[HEAD]![1] + bodyOf(pet).skull;
}

/** Every number in it, by where it is. */
function numbersIn(thing: unknown, path = ""): [string, number][] {
  if (typeof thing === "number") return [[path, thing]];
  if (!thing || typeof thing !== "object") return [];
  return Object.entries(thing).flatMap(([key, value]) => numbersIn(value, `${path}.${key}`));
}

describe("how large they are", () => {
  test("a giraffe looks down on everybody, and a rat looks up", () => {
    const [cat, rat, horse, elephant, giraffe] = (["black", "rat", "horse", "elephant", "giraffe"] as const).map(heightOf) as [number, number, number, number, number];
    expect(rat).toBeLessThan(cat * 0.8);
    expect(horse).toBeGreaterThan(cat * 1.7);
    expect(elephant).toBeGreaterThan(cat * 1.7);
    expect(giraffe).toBeGreaterThan(cat * 2.8);
  });

  test("whoever people have at home is as large as a cat", () => {
    for (const kind of ["ginger", "corgi", "rabbit", "fox"] as const) expect(sizeOf(kind)).toBe(1);
  });
});

describe("own units", () => {
  test.each(ANIMALS.map(({ id }) => id))("%s comes back out of them as it went in", (kind) => {
    const pet = petOf(kind);
    applyInput(pet, { kind: "grab", what: "pet", x: pet.x, y: 30 }, WORLD);
    run(pet, 0.4);
    const before = numbersIn(pet);
    inOwnUnits(pet, () => {});
    const after = new Map(numbersIn(pet));
    for (const [path, value] of before) expect({ path, value: after.get(path)! }).toEqual({ path, value: expect.closeTo(value, 6) });
  });

  test("in them the room is smaller for a large one, and its body is the one that was built", () => {
    const pet = petOf("elephant");
    const room = inOwnUnits(pet, (own) => ({ right: own.world(WORLD).right, spine: bodyOf(pet).spine }));
    expect(room).toEqual({ right: 445, spine: 13.4 });
    expect(bodyOf(pet).spine).toBe(26.8);
  });
});
