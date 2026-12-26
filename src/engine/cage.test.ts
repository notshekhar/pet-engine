import { describe, expect, test } from "bun:test";

import { CAGE_TALL } from "./cage";
import { type Company, letOut, lockIn, newCompany, notice, surprise } from "./company";
import type { PetKind } from "./animals";
import { newPet } from "./newPet";
import { applyInput } from "./step";
import type { Pet } from "./pet";
import type { World } from "./surfaces";
import { DOCK, SCREEN, desk, dockFor, headOf, isDoing, petAt, run } from "./testing/desk";

const WINDOWS: World = { ...desk, surfaces: [SCREEN, DOCK, { id: "window:1", from: 60, to: 300, y: 200 }, { id: "window:2", from: 500, to: 820, y: 330 }] };
const ALL: readonly PetKind[] = ["black", "corgi", "fox", "rabbit", "persian"];

/** On its feet, `floor` high, with its wool beside it. */
const standing = (kind: PetKind, x: number, floor: number, seed: number): Pet => newPet({ kind, x, floor, seed, wool: { x: x + 30 } });

const isShut = ({ cage }: Company): boolean => cage?.part === "shut";
const wallsOf = ({ cage }: Company): [number, number] => [cage!.x - cage!.wide / 2, cage!.x + cage!.wide / 2];

/** How far any of its bones is outside of the bars, in cm. */
function outside(company: Company, pet: Pet): number {
  const [left, right] = wallsOf(company);
  const top = company.cage!.home.y + CAGE_TALL;
  return Math.max(...pet.joints.slice(0, 5).map(([x, y]) => Math.max(left - x, x - right, y - top)));
}

function locked(kinds: readonly PetKind[], seed = 3, world = desk, beside?: number): Company {
  const company = dockFor(kinds, seed, beside);
  run(company, world, 3);
  lockIn(company, world);
  expect(run(company, world, 45, () => isShut(company))).toBe(true);
  return company;
}

describe("the cage", () => {
  test("drops only when all of them are under it, wherever they came from", () => {
    for (const seed of [1, 2, 3, 4]) {
      const company = newCompany([petAt("black", 400, seed), standing("corgi", 120, 200, seed + 9), standing("fox", 700, 330, seed + 5), standing("rabbit", 60, 0, seed + 3)]);
      lockIn(company, WINDOWS);
      expect(run(company, WINDOWS, 60, () => isShut(company))).toBe(true);
      for (const pet of company.pets) expect(outside(company, pet)).toBeLessThan(0);
    }
  }, 60_000);

  test("has room for ten, large and small", () => {
    const company = locked(["black", "corgi", "fox", "rabbit", "persian", "giraffe", "elephant", "rat", "lion", "horse"], 3, desk, 33);
    for (const pet of company.pets) expect(outside(company, pet)).toBeLessThan(0);
  });

  test("nobody gets out, whatever they do and however hard you throw them", () => {
    const company = locked(ALL);
    let furthest = -Infinity;
    let throws = 0;
    for (const pet of company.pets) {
      const [x, y] = headOf(pet);
      applyInput(pet, { kind: "grab", what: "pet", x, y }, desk);
      run(company, desk, 0.5, () => applyInput(pet, { kind: "move", x: x + (throws % 2 ? 900 : -900), y: y + 400 }, desk));
      applyInput(pet, { kind: "drop" }, desk);
      throws++;
      run(company, desk, 20, () => { furthest = Math.max(furthest, ...company.pets.map((one) => outside(company, one))); });
    }
    expect(furthest).toBeLessThan(1);
    expect(company.pets.every((pet) => Math.abs(pet.floor - DOCK.y) < 1)).toBe(true);
  }, 60_000);

  test("a body that flies against the bars shakes it", () => {
    const company = locked(["ginger"]);
    run(company, desk, 6);
    const [pet] = company.pets as [Pet];
    const swayed = (): number => Math.abs(company.cage!.sway.at);
    const [x, y] = headOf(pet);
    applyInput(pet, { kind: "grab", what: "pet", x, y }, desk);
    let t = 0;
    run(company, desk, 0.3, () => applyInput(pet, { kind: "move", x, y: y + 30 }, desk));
    run(company, desk, 0.06, () => applyInput(pet, { kind: "move", x: x + 600 * (t += 1 / 240), y: y + 30 }, desk));
    const before = swayed();
    applyInput(pet, { kind: "drop" }, desk);
    let most = 0;
    run(company, desk, 1, () => { most = Math.max(most, swayed()); });
    expect(most).toBeGreaterThan(before + 0.004);
  });

  test("they live on in there, pull at the bars, and nothing large happens to them", () => {
    const company = locked(["black", "corgi"]);
    const did = new Set<string>();
    surprise(company, desk, "tornado");
    expect(company.surprise).toBeNull();
    run(company, desk, 240, () => { for (const { plan } of company.pets) if (plan[0]) did.add(plan[0].do); });
    expect(did.has("rattle")).toBe(true);
    expect(did.size).toBeGreaterThan(14);
    expect(company.surprise).toBeNull();
  }, 60_000);

  test("wool that stayed outside lies where it was, and is not pulled through the bars", () => {
    const company = dockFor(["ginger"]);
    const [pet] = company.pets as [Pet];
    lockIn(company, desk);
    run(company, desk, 45, () => isShut(company));
    // You take it out.
    const [, right] = wallsOf(company);
    applyInput(pet, { kind: "grab", what: "wool", x: pet.wool.x, y: pet.wool.y }, desk);
    run(company, desk, 0.6, () => applyInput(pet, { kind: "move", x: right + 40, y: 60 }, desk));
    applyInput(pet, { kind: "move", x: right + 40, y: 40 }, desk);
    run(company, desk, 0.5);
    applyInput(pet, { kind: "drop" }, desk);
    run(company, desk, 40);
    expect(pet.wool.x).toBeGreaterThan(right);
  });

  test("moves along with the Dock, and they in it", () => {
    const company = locked(["black", "corgi"]);
    run(company, desk, 5);
    const places = company.pets.map((pet) => pet.x - company.cage!.x);
    const moved: World = { ...desk, surfaces: [SCREEN, { ...DOCK, from: DOCK.from + 60, to: DOCK.to + 60, y: DOCK.y + 9 }] };
    run(company, moved, 1 / 240);
    company.pets.forEach((pet, i) => expect(pet.x - company.cage!.x).toBeCloseTo(places[i]!, 0));
    run(company, moved, 5);
    // Without a Dock it stands at the bottom of the screen.
    const bare: World = { ...desk, surfaces: [SCREEN] };
    run(company, bare, 5);
    expect(company.cage!.y).toBe(0);
    for (const pet of company.pets) expect(outside(company, pet)).toBeLessThan(0);
  });

  test("open again, it is pulled up, and they go where they like", () => {
    const company = locked(["black", "corgi"]);
    run(company, desk, 5);
    const [left, right] = wallsOf(company);
    letOut(company);
    expect(run(company, desk, 8, () => company.cage === null)).toBe(true);
    expect(run(company, desk, 60, () => company.pets.every(({ x }) => x < left || x > right) || company.pets.some(({ x }) => x < left - 10 || x > right + 10))).toBe(true);
  });

  test("whoever you hold is waited for", () => {
    const company = dockFor(["black", "corgi"]);
    const [pet] = company.pets as [Pet];
    applyInput(pet, { kind: "grab", what: "pet", x: 200, y: 300 }, desk);
    lockIn(company, desk);
    run(company, desk, 15);
    expect(company.cage!.part).toBe("comes");
    applyInput(pet, { kind: "drop" }, desk);
    expect(run(company, desk, 30, () => isShut(company))).toBe(true);
  });

  test("something sudden is still looked at", () => {
    const company = locked(["black"]);
    run(company, desk, 16);
    company.pets[0]!.plan = [{ do: "rest", for: 5, t: 0 }];
    notice(company, 700, 300);
    expect(run(company, desk, 1, () => isDoing(company.pets[0]!, "stare"))).toBe(true);
  });
});
