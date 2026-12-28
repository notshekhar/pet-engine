import { describe, expect, test } from "bun:test";

import { setPlan } from "../ideas";
import { ANIMALS } from "../animals";
import { doesEver } from "../doings";
import { LEG, STEP } from "../skeleton";
import { applyInput, stepPet } from "../step";
import type { Pet } from "../pet";
import { DOCK, desk, headOf, petAt } from "../testing/desk";
import { PASTIMES, type PastimeName, pastimeIdeas } from ".";

/** Runs until `when`, and says how long that took. */
function until(pet: Pet, seconds: number, when: () => boolean): number {
  for (let i = 0; i < seconds / STEP; i++) {
    stepPet(pet, desk);
    if (when()) return i * STEP;
  }
  return Infinity;
}
const namesAt = (hour: number, x = 440, floor = DOCK.y): PastimeName[] => pastimeIdeas(Object.assign(petAt("corgi", x), { hour, floor }), desk).map(([name]) => name);

function begin(name: PastimeName): Pet {
  const pet = petAt("corgi", name === "fishing" ? DOCK.to - 14 : 440);
  setPlan(pet, [{ do: "pastime", with: name, for: 8 }]);
  stepPet(pet, desk);
  expect(pet.prop?.kind).toBe(name);
  return pet;
}

describe.each([...PASTIMES])("%s", (name) => {
  test("goes on for a while, then it is over and the thing is gone", () => {
    const pet = begin(name);
    const took = until(pet, 14, () => pet.prop === null);
    expect(took).toBeGreaterThan(8);
    expect(took).toBeLessThan(9.5);
    expect(pet.joints.flat().every(Number.isFinite)).toBe(true);
    expect(pet.floor).toBe(DOCK.y);
  });

  test("the thing goes away when you pick the pet up", () => {
    const pet = begin(name);
    until(pet, 2, () => false);
    const [x, y] = headOf(pet);
    applyInput(pet, { kind: "grab", what: "pet", x, y }, desk);
    expect(until(pet, 1, () => pet.prop === null)).toBeLessThan(1);
  });
});

test("a bath is for a capybara, a tree for a koala, what grows and burns on Oren for its elder, and nobody else has any of them", () => {
  const whoLikes = (name: PastimeName): string[] => ANIMALS.map(({ id }) => id).filter((kind) => doesEver({ kind }, name));
  expect(["bath", "tree", "blueFlower", "wetFire"].map((name) => whoLikes(name as PastimeName))).toEqual([["capybara"], ["koala"], ["oren-elder"], ["oren-elder"]]);
});

test("a koala stands at its tree with both arms round it, and sleeps", () => {
  const pet = petAt("koala", 440);
  setPlan(pet, [{ do: "pastime", with: "tree", for: 14 }]);
  until(pet, 7, () => false);
  const { x } = pet.prop!;
  const arms = [0, 1].map((leg) => pet.joints[LEG[leg]!.first + 3]!);
  for (const [at] of arms) expect(Math.abs(at - x)).toBeLessThan(4);
  expect(pet.eyes.at).toBeLessThan(0.1);
});

test("an elder waits until its flower is open, and only then it is glad", () => {
  const pet = petAt("oren-elder", 440);
  setPlan(pet, [{ do: "pastime", with: "blueFlower", for: 14 }]);
  const sayings = (): string[] => pet.puffs.map(({ says }) => says);
  until(pet, 7, () => false);
  expect(pet.prop!.done).toBeGreaterThan(0.2);
  expect(pet.prop!.done).toBeLessThan(0.9);
  expect(sayings()).toEqual([]);
  expect(until(pet, 5, () => sayings().includes("hooom"))).toBeLessThan(5);
  expect(pet.prop!.done).toBe(1);
});

test("its fire comes, a little larger every time, and goes out every time", () => {
  const pet = petAt("oren-elder", 440);
  setPlan(pet, [{ do: "pastime", with: "wetFire", for: 17 }]);
  const highest: number[] = [];
  let was = 0;
  until(pet, 16.5, () => {
    const now = pet.prop?.done ?? 0;
    if (now > 0 && was === 0) highest.push(0);
    if (now > 0) highest[highest.length - 1] = Math.max(highest.at(-1)!, now);
    was = now;
    return false;
  });
  expect(highest).toHaveLength(3);
  expect(highest).toEqual([...highest].sort((one, other) => one - other));
  expect(pet.prop!.done).toBe(0);
});

test("each has its time of the day and its place", () => {
  expect(namesAt(21)).toEqual(expect.arrayContaining(["campfire", "telescope", "fishing"]));
  expect(namesAt(21)).not.toContain("sunbathe");
  expect(namesAt(13)).toContain("sunbathe");
  expect(namesAt(13)).not.toContain("campfire");
  expect(namesAt(8)).toContain("coffee");
  // Nobody fishes at the bottom of the screen.
  expect(namesAt(13, 100, 0)).not.toContain("fishing");
});
