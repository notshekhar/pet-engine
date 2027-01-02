import { describe, expect, test } from "bun:test";
import { ANIMALS } from "../engine/animals";
import { inOwnUnits } from "../engine/ownUnits";
import type { Pet } from "../engine/pet";
import { HEAD } from "../engine/skeleton";
import { PetLife } from "../life/life";
import { petShadowBox, puffsBox } from "./around";
import { type View, look, viewFor } from "./camera";
import { petSheet } from "./pet";

const ROOM = { width: 1200, height: 800, surfaces: [{ id: "ground", from: 0, to: 1200, top: 800, isHome: true }] };
/** In cm: as high as a hand lifts it. */
const LIFTED = 150;

/** One that is held far over the floor, and what `see` makes of it in its own units. */
function lifted<T>(kind: Pet["kind"], see: (pet: Pet, view: View) => T): T {
  const life = new PetLife(ROOM, { kinds: [kind], size: "large", follows: false, inCage: false }, 7);
  const { pet } = life;
  const [x, y] = pet.joints[HEAD]!;
  life.tell({ kind: "grab", what: "pet", x, y });
  life.tell({ kind: "move", x, y: LIFTED });
  life.advance(0.2);
  for (let i = 0; i < 10; i++) life.advance(0.1);
  return inOwnUnits(pet, () => see(pet, viewFor(life.view, pet.size)));
}

describe.each(ANIMALS.map(({ id }) => id))("%s in the air", (kind) => {
  test("has its shadow on the floor, with room for all of it", () => {
    lifted(kind, (pet, view) => {
      const box = petShadowBox(pet, view.camera);
      const [, floor] = look(view.camera, [pet.x, pet.floor, pet.z]);
      expect(box.top).toBeLessThan(floor);
      expect(box.bottom).toBeGreaterThan(floor);
    });
  });

  test("has room for every joint on its sheet", () => {
    lifted(kind, (pet, view) => {
      const { x, y, size } = petSheet(pet, view);
      for (const joint of pet.joints) {
        const [across, down] = look(view.camera, joint);
        const [left, top] = [view.left + (across - view.camera.x) * view.scale - x, view.floor + down * view.scale - y];
        for (const at of [left, top]) expect(at > 0 && at < size).toBe(true);
      }
    });
  });
});

test("a butterfly that flies off is still on the sheet of its pet", () => {
  const life = new PetLife(ROOM, { kinds: ["black"], size: "large", follows: false, inCage: false }, 7);
  const { pet } = life;
  const before = petSheet(pet, life.view).size;
  pet.butterfly = { at: [pet.x + 62, pet.floor + 62, pet.z], speed: [0, 0, 0], t: 1, leaving: 0, way: 1, hue: 0 };
  const { x, size } = petSheet(pet, life.view);
  expect(size).toBeGreaterThan(before);
  expect(life.view.left + (pet.x + 62 - life.view.camera.x) * life.view.scale).toBeLessThan(x + size);
});

test("a word has room where it was said, wherever its pet has gone", () => {
  const life = new PetLife(ROOM, { kinds: ["black"], size: "large", follows: false, inCage: false }, 7);
  const { pet, view } = life;
  pet.puffs = [{ says: "oink oink!", x: pet.x + 90, y: 40, z: 0, way: 1, t: 0.5 }];
  const { left, right } = puffsBox(pet, view);
  expect(left).toBeLessThan(pet.x + 90 - 20);
  expect(right).toBeGreaterThan(pet.x + 90 + 20);
});
