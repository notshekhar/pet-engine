import { describe, expect, test } from "bun:test";

import type { Pet } from "../engine/pet";
import { PetLife } from "../life/life";
import { Pacing, TICK } from "./pace";

const ROOM = { width: 1500, height: 900, surfaces: [{ id: "screen", from: 0, to: 1500, top: 900 }] };
const lifeOf = (...kinds: Pet["kind"][]): PetLife => new PetLife(ROOM, { kinds, size: "small", follows: false, inCage: false }, 3);

/** It rests from now on, and has settled down. */
function layDown(life: PetLife, pet: Pet): void {
  pet.plan = [{ do: "rest", t: 0, for: 1e6 }];
  for (let i = 0; i < 40; i++) life.advance(0.1);
}

const runTo = (x: number): Pet["plan"] => [{ do: "go", t: 0, x, pace: "run" }];

/** The page's loop, without a page: how often each was drawn, and how often anything was, in this many seconds. */
function watch(life: PetLife, seconds: number, each: () => void = () => {}): { readonly of: ReadonlyMap<Pet, number>; readonly frames: number } {
  const pacing = new Pacing();
  const of = new Map<Pet, number>();
  let frames = 0;
  for (let now = 0, last = 0; now < seconds * 1000; ) {
    each();
    life.advance((now - last) / 1000);
    last = now;
    const due = pacing.due(life, now);
    if (due.size) frames += 1;
    for (const pet of due) of.set(pet, (of.get(pet) ?? 0) + 1);
    now += pacing.wait(life, now);
  }
  return { of, frames };
}

describe("how often a pet is drawn", () => {
  test("one that lies still hardly ever, and one that runs at every tick", () => {
    const resting = lifeOf("black");
    layDown(resting, resting.pet);
    expect(watch(resting, 4).frames).toBeLessThan(4 * 16);
    const running = lifeOf("black");
    running.pet.plan = runTo(1100);
    // From standing to running and back again takes its time too.
    expect(watch(running, 3).frames).toBeGreaterThan(3 * 30);
  });

  test("whoever falls is never late", () => {
    const life = lifeOf("black");
    life.tell({ kind: "grab", what: "pet", x: life.pet.x, y: 60 });
    expect(watch(life, 1).frames).toBeGreaterThan(58);
  });

  test("a pet beside one that runs is still drawn as seldom as it needs", () => {
    const life = lifeOf("black", "ginger");
    const [runs, sleeps] = life.pets as [Pet, Pet];
    layDown(life, sleeps);
    const { of } = watch(life, 3, () => {
      if (runs.plan[0]?.do !== "go") runs.plan = runTo(runs.x > 600 ? 100 : 1000);
    });
    expect(of.get(sleeps)!).toBeLessThan(of.get(runs)! / 2);
  });

  test("two of them that are drawn at different paces share their frames", () => {
    const life = lifeOf("black", "ginger");
    const { of, frames } = watch(life, 5);
    expect(frames).toBeLessThanOrEqual(Math.max(...of.values()) * 1.15);
  });

  test("all are drawn at the next tick when something happened", () => {
    const life = lifeOf("black", "ginger");
    const pacing = new Pacing();
    pacing.due(life, 0);
    pacing.hurry();
    expect(pacing.wait(life, 1)).toBeLessThanOrEqual(TICK);
    expect(pacing.due(life, TICK).size).toBe(2);
  });
});
