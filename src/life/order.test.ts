import { describe, expect, test } from "bun:test";

import { newPet } from "../engine/newPet";
import type { Pet } from "../engine/pet";
import { DepthOrder } from "./order";

const petAt = (kind: Pet["kind"], z = 0): Pet => newPet({ kind, x: 100, z, floor: 0, seed: 1, wool: { x: 130, z } });
const named = (order: DepthOrder, pets: readonly Pet[]): string[] => order.of(pets).map(({ pet, what }) => `${pet.kind} ${what}`);

describe("who is in front of whom", () => {
  test("a ball in a mouth is right in front of the one that has it, and behind whoever is in front of that one", () => {
    const pets = [petAt("black"), petAt("ginger"), petAt("tuxedo")];
    const [black] = pets as [Pet];
    const order = new DepthOrder();
    order.of(pets);
    black.hasWool = true;
    expect(named(order, pets).slice(0, 3)).toEqual(["black pet", "black wool", "ginger pet"]);
    // And it stays there when it is put down.
    black.hasWool = false;
    expect(named(order, pets).slice(0, 3)).toEqual(["black pet", "black wool", "ginger pet"]);
  });

  test("whoever is nearer is in front, and a hair's breadth is not nearer", () => {
    const pets = [petAt("black"), petAt("ginger")];
    const [black, ginger] = pets as [Pet, Pet];
    const order = new DepthOrder();
    black.z = 1;
    expect(named(order, pets).indexOf("black pet")).toBeLessThan(named(order, pets).indexOf("ginger pet"));
    black.z = 30;
    expect(named(order, pets).at(-1)).toBe("black pet");
    ginger.z = 31;
    expect(named(order, pets).at(-1)).toBe("black pet");
  });

  test("what you hold is in front of all of them, and one that is gone is gone", () => {
    const pets = [petAt("black"), petAt("ginger")];
    const [black, ginger] = pets as [Pet, Pet];
    const order = new DepthOrder();
    black.hold = { what: "pet", x: 0, y: 0, vx: 0, vy: 0, t: 0, to: { x: 0, y: 0 }, lag: { x: 0, y: 0 } };
    expect(named(order, pets).at(-1)).toBe("black pet");
    expect(named(order, [ginger])).toEqual(["ginger pet", "ginger wool"]);
  });
});
