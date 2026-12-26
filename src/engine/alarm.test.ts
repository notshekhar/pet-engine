import { describe, expect, test } from "bun:test";

import { notice } from "./company";
import type { Pet } from "./pet";
import { applyInput } from "./step";
import { DOCK, desk, dockFor, isDoing, run, throwIt } from "./testing/desk";

const THREE = ["black", "corgi", "fox"] as const;
const CATS = ["black", "ginger", "tiger"] as const;

describe("something sudden", () => {
  test("wool that you throw is run after, by the other cats too", () => {
    const company = dockFor(CATS);
    run(company, desk, 1);
    const [owner] = company.pets;
    throwIt(company, owner!, "wool", 250, 250);
    const ran = new Set<Pet>();
    run(company, desk, 7, () => company.pets.forEach((pet) => isDoing(pet, "goForIt") && ran.add(pet)));
    expect(ran.size).toBe(3);
    // And it does not go on for ever.
    expect(run(company, desk, 10, () => company.alarm === null)).toBe(true);
    for (const pet of company.pets) expect(pet.goal).toBeNull();
  });

  test("they come down from the Dock for it, and get to where it is", () => {
    const company = dockFor(CATS);
    run(company, desk, 3);
    const [owner] = company.pets;
    throwIt(company, owner!, "wool", -450, 300);
    const hasCome = company.pets.map(() => false);
    run(company, desk, 8, () => company.pets.forEach((pet, i) => { hasCome[i] ||= !pet.inAir && pet.floor === 0 && Math.abs(pet.x - owner!.wool.x) < 110; }));
    expect(hasCome).toEqual([true, true, true]);
  });

  test("wool is nothing to a dog, a fox or a cow: they see it fly, and leave it to the cats", () => {
    const company = dockFor(["black", "corgi", "fox", "cow"]);
    run(company, desk, 1);
    const [owner, ...others] = company.pets;
    throwIt(company, owner!, "wool", 250, 250);
    const did = new Set<string>();
    run(company, desk, 6, () => others.forEach((pet) => company.alarm && pet.plan[0] && did.add(pet.plan[0].do)));
    expect(did.has("stare")).toBe(true);
    expect(did.has("goForIt") || did.has("swat")).toBe(false);
  });

  test("one that is alone runs after its wool as well", () => {
    const company = dockFor(["corgi"]);
    run(company, desk, 1);
    throwIt(company, company.pets[0]!, "wool", 200, 200);
    expect(run(company, desk, 7, () => isDoing(company.pets[0]!, "goForIt"))).toBe(true);
  });

  test("a friend that you throw is looked at, and lands on its feet", () => {
    const company = dockFor(THREE);
    run(company, desk, 1);
    const [thrown, ...others] = company.pets;
    throwIt(company, thrown!, "pet", 150, 350);
    expect(run(company, desk, 1, () => others.every((pet) => isDoing(pet, "stare") || isDoing(pet, "goForIt")))).toBe(true);
    run(company, desk, 6);
    expect(thrown!.loose).toBeNull();
    expect(company.alarm).toBeNull();
  });

  test("whoever is in the way of it gets out of it", () => {
    const company = dockFor(["black", "corgi"]);
    run(company, desk, 1);
    const [owner, other] = company.pets;
    Object.assign(owner!.wool, { x: other!.x - 60, y: DOCK.y + 14 });
    throwIt(company, owner!, "wool", 450, 60);
    expect(run(company, desk, 1, () => isDoing(other!, "flinch"))).toBe(true);
  });

  test("wool that you set down gently is no news", () => {
    const company = dockFor(THREE);
    run(company, desk, 1);
    throwIt(company, company.pets[0]!, "wool", 10, 5);
    expect(run(company, desk, 1, () => company.alarm !== null)).toBe(false);
  });

  test("a window that opens is looked at for a moment, and the next one right after it is not", () => {
    const company = dockFor(THREE);
    run(company, desk, 1);
    notice(company, 700, 300);
    expect(run(company, desk, 1, () => company.pets.every((pet) => isDoing(pet, "stare")))).toBe(true);
    expect(run(company, desk, 2, () => company.alarm === null)).toBe(true);
    notice(company, 700, 300);
    expect(company.alarm).toBeNull();
  });

  test("the one that calls you does not care", () => {
    const company = dockFor(["black", "corgi"]);
    applyInput(company.pets[1]!, { kind: "mood", mood: "calling" }, desk);
    run(company, desk, 1);
    notice(company, 700, 300);
    expect(run(company, desk, 1, () => isDoing(company.pets[1]!, "stare"))).toBe(false);
  });
});
